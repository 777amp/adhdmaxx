import Foundation
import os
import CoreImage
import ImageIO
import CoreGraphics
import CoreText
import UniformTypeIdentifiers

struct ImageStep: Decodable {
  let op: String
  let width, height, x, y, slot, maxPixels: Int?
  let degrees, opacity, fontSize: Double?
  let axis, text, name: String?
  let parameters: [String:Double]?
  let brightness, contrast, saturation, exposure, blur, sharpen: Double?
}

/// Used only on PaperService's serial worker. The guest supplies operations, never URLs or CI kernels.
final class ImagePipeline {
  private static let formats: [String:UTType] = [
    "jpg": .jpeg, "jpeg": .jpeg, "png": .png, "heic": .heic, "tif": .tiff, "tiff": .tiff, "gif": .gif
  ]
  private static let writers = Set(CGImageDestinationCopyTypeIdentifiers() as? [String] ?? [])
  private static let space = CGColorSpace(name: CGColorSpace.sRGB)!
  private static let context = CIContext(options:[.cacheIntermediates:false])
  private static let maxArea = 12_600_000
  private static let side = 8192
  private typealias Ranges = [String:ClosedRange<Double>]
  // Scalar inputs only. Exclude generators, custom kernels and arbitrary KVC keys.
  private static let catalog: [String:Ranges] = [
    "CIColorControls":["inputBrightness": -1...1,"inputContrast":0...4,"inputSaturation":0...2],
    "CIExposureAdjust":["inputEV": -8...8],
    "CIGaussianBlur":["inputRadius":0...60],
    "CISharpenLuminance":["inputSharpness":0...2],
    "CISepiaTone":["inputIntensity":0...1],
    "CIVignette":["inputIntensity":0...2,"inputRadius":0...4],
    "CIColorPosterize":["inputLevels":2...30],
    "CIPixellate":["inputScale":1...200],
    "CIBloom":["inputRadius":0...40,"inputIntensity":0...1],
    "CIGammaAdjust":["inputPower":0.1...4],
    "CIUnsharpMask":["inputRadius":0...30,"inputIntensity":0...2],
    "CIPhotoEffectMono":[:],"CIPhotoEffectNoir":[:],"CIPhotoEffectChrome":[:],
    "CIPhotoEffectFade":[:],"CIPhotoEffectInstant":[:],"CIColorInvert":[:]
  ]
  static func capabilities() -> [String:Any] {
    var filters = [[String:Any]]()
    for name in catalog.keys.sorted() {
      guard let filter = CIFilter(name:name), let ranges = catalog[name],
            ranges.keys.allSatisfy({filter.inputKeys.contains($0)}) else { continue }
      filter.setDefaults()
      var params = [String:Any]()
      for (key,range) in ranges {
        var description: [String:Any] = ["min":range.lowerBound,"max":range.upperBound]
        if let value = filter.value(forKey:key) as? NSNumber { description["default"] = value }
        params[key] = description
      }
      filters.append(["name":name,"parameters":params])
    }
    return ["formats":formats.filter { writers.contains($0.value.identifier) }.keys.sorted(),
            "filters":filters,"maxPixels":maxArea,"maxSide":side]
  }

  private let source: CGImageSource
  private let raw: NSDictionary
  private let width, height, orientation: Int
  init(_ url: URL) throws {
    let options = [kCGImageSourceShouldCache:false] as CFDictionary
    guard let src = CGImageSourceCreateWithURL(url as CFURL,options), CGImageSourceGetCount(src)>0,
          let props = CGImageSourceCopyPropertiesAtIndex(src,0,options) as? [String:Any],
          let w = props[kCGImagePropertyPixelWidth as String] as? NSNumber,
          let h = props[kCGImagePropertyPixelHeight as String] as? NSNumber else {
      throw fail("invalid","Cannot inspect this image")
    }
    width = w.intValue
    height = h.intValue
    guard (1...65535).contains(width), (1...65535).contains(height), width * height <= 100_000_000 else {
      throw fail("limit","Image exceeds the 100 MP source limit")
    }
    source = src
    raw = props as NSDictionary
    orientation = (props[kCGImagePropertyOrientation as String] as? NSNumber)?.intValue ?? 1
  }
  private var orientedWidth:Int { (5...8).contains(orientation) ? height : width }
  private var orientedHeight:Int { (5...8).contains(orientation) ? width : height }
  private func fields(_ key:CFString) -> [String:Any] {
    guard let dict = raw[key] as? [String:Any] else { return [:] }
    var result = [String:Any]()
    for (name,value) in dict.prefix(128) {
      if let number = value as? NSNumber, number.doubleValue.isFinite { result[name] = number }
      else if let text = value as? String { result[name] = String(text.prefix(512)) }
      else if let list = value as? [NSNumber] { result[name] = list.prefix(32).filter { $0.doubleValue.isFinite } }
    }
    return result
  }
  func info() -> [String:Any] {
    ["width":orientedWidth,"height":orientedHeight,"rawWidth":width,"rawHeight":height,
     "orientation":orientation,"type":(CGImageSourceGetType(source) as String?) ?? "unknown",
     "frames":CGImageSourceGetCount(source),"hasAlpha":raw[kCGImagePropertyHasAlpha] as? Bool ?? false,
     "exif":fields(kCGImagePropertyExifDictionary),"gps":fields(kCGImagePropertyGPSDictionary),
     "tiff":fields(kCGImagePropertyTIFFDictionary),"iptc":fields(kCGImagePropertyIPTCDictionary)]
  }
  private static func memoryCheck(_ pixels:Int) throws {
    // Leave room for native decoders, the render target and encoder scratch space.
    #if os(iOS) && !targetEnvironment(simulator) && !targetEnvironment(macCatalyst)
    let available = os_proc_available_memory()
    if available > 0 && available < pixels * 24 + 48_000_000 {
      throw fail("limit","Insufficient memory. Start with a smaller thumbnail.")
    }
    #endif
  }
  private static func validate(_ w:Int,_ h:Int) throws {
    guard (1...side).contains(w), (1...side).contains(h), w*h <= maxArea else {
      throw fail("limit","Use a smaller image or start with a thumbnail")
    }
  }
  private func decode(_ limit:Int) throws -> CIImage {
    guard (1...Self.side).contains(limit) else { throw fail("limit","Decode size out of range") }
    let ratio = min(1,Double(limit)/Double(max(width,height)))
    let w = Int(ceil(Double(width)*ratio)), h = Int(ceil(Double(height)*ratio))
    try Self.validate(w,h)
    try Self.memoryCheck(w*h)
    // ImageIO applies mirrored EXIF orientations before the first coordinate-based operation.
    let options: [CFString:Any] = [
      kCGImageSourceCreateThumbnailFromImageAlways:true,
      kCGImageSourceCreateThumbnailWithTransform:true,
      kCGImageSourceThumbnailMaxPixelSize:limit,
      kCGImageSourceShouldCacheImmediately:true
    ]
    guard let decoded = CGImageSourceCreateThumbnailAtIndex(source,0,options as CFDictionary) else { throw fail("failed","Image decoding failed") }
    try Self.validate(decoded.width,decoded.height)
    return CIImage(cgImage:decoded)
  }
  private static func normalized(_ image:CIImage) throws -> CIImage {
    let e = image.extent
    guard !e.isInfinite, !e.isNull, e.width.isFinite, e.height.isFinite, e.width <= CGFloat(side), e.height <= CGFloat(side) else { throw fail("limit","Invalid canvas dimensions") }
    let w = Int(e.width.rounded()), h = Int(e.height.rounded())
    try validate(w,h)
    return image.transformed(by:CGAffineTransform(translationX: -e.minX,y: -e.minY)).cropped(to:CGRect(x:0,y:0,width:w,height:h))
  }
  private static func size(_ step:ImageStep,_ w:Int,_ h:Int) throws -> (Int,Int) {
    if step.op == "thumbnail" {
      guard let limit = step.maxPixels,(1...side).contains(limit) else { throw fail("invalid","Set maxPixels from 1 to 8192") }
      let ratio = min(1,Double(limit)/Double(max(w,h)))
      return (max(1,Int((Double(w)*ratio).rounded())),max(1,Int((Double(h)*ratio).rounded())))
    }
    guard step.width != nil || step.height != nil, (1...side).contains(step.width ?? 1), (1...side).contains(step.height ?? 1) else { throw fail("invalid","Specify a positive width or height") }
    let a = step.width ?? max(1,Int((Double(w)*Double(step.height ?? h)/Double(h)).rounded()))
    let b = step.height ?? max(1,Int((Double(h)*Double(step.width ?? w)/Double(w)).rounded()))
    try validate(a,b)
    return (a,b)
  }
  private static func resized(_ image:CIImage,_ w:Int,_ h:Int) throws -> CIImage {
    try validate(w,h)
    let sx = CGFloat(w)/image.extent.width, sy = CGFloat(h)/image.extent.height
    if sx == 1 && sy == 1 { return image }
    return image.clampedToExtent().transformed(by:CGAffineTransform(scaleX:sx,y:sy),highQualityDownsample:true)
      .cropped(to:CGRect(x:0,y:0,width:w,height:h))
  }
  private static func filtered(_ input:CIImage,_ name:String,_ values:[String:Double]) throws -> CIImage {
    guard let ranges = catalog[name],let filter = CIFilter(name:name) else { throw fail("unsupported","Filter unavailable") }
    filter.setDefaults()
    let clamp = ["CIGaussianBlur","CIUnsharpMask","CIBloom","CISharpenLuminance"].contains(name)
    filter.setValue(clamp ? input.clampedToExtent() : input,forKey:kCIInputImageKey)
    for (key,value) in values {
      guard let range = ranges[key], range.contains(value), filter.inputKeys.contains(key) else { throw fail("invalid","Invalid filter parameter: " + key) }
      filter.setValue(NSNumber(value:value),forKey:key)
    }
    guard let output = filter.outputImage else { throw fail("failed","Filter failed") }
    return output.cropped(to:input.extent)
  }
  private static func label(_ s:ImageStep) throws -> CIImage {
    let size = s.fontSize ?? 32
    guard (6...256).contains(size),let text = s.text,!text.isEmpty,text.utf8.count <= 1024 else { throw fail("invalid","Invalid watermark text or font size") }
    let font = CTFontCreateWithName("Helvetica-Bold" as CFString,CGFloat(size),nil)
    let attrs:[NSAttributedString.Key:Any] = [
      NSAttributedString.Key(kCTFontAttributeName as String):font,
      NSAttributedString.Key(kCTForegroundColorAttributeName as String):CGColor(gray:1,alpha:1)
    ]
    let line = CTLineCreateWithAttributedString(NSAttributedString(string:text,attributes:attrs))
    var ascent:CGFloat = 0, descent:CGFloat = 0
    let w = Int(ceil(CTLineGetTypographicBounds(line,&ascent,&descent,nil)))+8
    let h = Int(ceil(ascent+descent))+8
    guard w <= 4096,h <= 512,let ctx = CGContext(data:nil,width:w,height:h,bitsPerComponent:8,bytesPerRow:0,space:space,bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue) else { throw fail("limit","Watermark too large") }
    ctx.setShadow(offset:CGSize(width:1,height: -1),blur:2,color:CGColor(gray:0,alpha:0.8))
    ctx.textPosition = CGPoint(x:4,y:descent+4)
    CTLineDraw(line,ctx)
    guard let cg = ctx.makeImage() else { throw fail("failed","Watermark rendering failed") }
    return CIImage(cgImage:cg)
  }
  private static func composite(_ layer:CIImage,over base:CIImage,_ s:ImageStep) throws -> CIImage {
    let x = s.x ?? 0, y = s.y ?? 0, opacity = s.opacity ?? 1
    guard (0...1).contains(opacity),(-side...side).contains(x),(-side...side).contains(y) else { throw fail("invalid","Invalid overlay placement") }
    let positioned = layer.transformed(by:CGAffineTransform(translationX:CGFloat(x),y:base.extent.height-CGFloat(y)-layer.extent.height))
    let faded = positioned.applyingFilter("CIColorMatrix",parameters:["inputAVector":CIVector(x:0,y:0,z:0,w:CGFloat(opacity))])
    return faded.composited(over:base).cropped(to:base.extent)
  }
  private func encode(_ image:CIImage,_ url:URL,_ quality:Double,_ policy:String,_ check:() throws -> Void) throws -> [String:Any] {
    guard let type = Self.formats[url.pathExtension.lowercased()],Self.writers.contains(type.identifier) else { throw fail("unsupported","Image encoder not available") }
    guard (0...1).contains(quality),["strip","preserve","removeGPS"].contains(policy) else { throw fail("invalid","Invalid output options") }
    var properties:[CFString:Any] = [kCGImagePropertyOrientation:1]
    if type == .jpeg || type == .heic { properties[kCGImageDestinationLossyCompressionQuality] = quality }
    if policy != "strip" {
      var exif = fields(kCGImagePropertyExifDictionary)
      exif[kCGImagePropertyExifPixelXDimension as String] = Int(image.extent.width)
      exif[kCGImagePropertyExifPixelYDimension as String] = Int(image.extent.height)
      properties[kCGImagePropertyExifDictionary] = exif
      var tiff = fields(kCGImagePropertyTIFFDictionary)
      tiff[kCGImagePropertyTIFFOrientation as String] = 1
      properties[kCGImagePropertyTIFFDictionary] = tiff
      if policy == "preserve" {
        properties[kCGImagePropertyGPSDictionary] = fields(kCGImagePropertyGPSDictionary)
        properties[kCGImagePropertyIPTCDictionary] = fields(kCGImagePropertyIPTCDictionary)
      }
    }
    let flattened = type == .jpeg
    let output = flattened ? image.composited(over:CIImage(color:CIColor(red:1,green:1,blue:1)).cropped(to:image.extent)) : image
    try check()
    try Self.memoryCheck(Int(image.extent.width*image.extent.height))
    guard let cg = Self.context.createCGImage(output,from:output.extent,format:.RGBA8,colorSpace:Self.space),
          let dest = CGImageDestinationCreateWithURL(url as CFURL,type.identifier as CFString,1,nil) else { throw fail("failed","Could not render image") }
    try check()
    CGImageDestinationAddImage(dest,cg,properties as CFDictionary)
    guard CGImageDestinationFinalize(dest) else { throw fail("failed","Image encoding failed") }
    try check()
    let verified = try ImagePipeline(url)
    guard verified.width == cg.width,verified.height == cg.height,verified.orientation == 1,
          policy == "preserve" || verified.raw[kCGImagePropertyGPSDictionary] == nil else { throw fail("failed","Output dimensions or metadata verification failed") }
    let bytes = try FileManager.default.attributesOfItem(atPath:url.path)[.size] as? NSNumber
    return ["width":cg.width,"height":cg.height,"type":type.identifier,"bytes":bytes?.intValue ?? 0,"hasAlpha":verified.raw[kCGImagePropertyHasAlpha] as? Bool ?? false]
  }
  func write(_ url:URL,urls:[URL],steps:[ImageStep],quality:Double,metadata:String,check:() throws -> Void) throws -> [String:Any] {
    guard steps.count <= 24, urls.count <= 5 else { throw fail("limit","Too many transformations or overlays") }
    defer { Self.context.clearCaches() }
    try check()
    var limit = max(width,height)
    var firstSize: (Int,Int)?
    if let first = steps.first,first.op == "thumbnail" || first.op == "resize" {
      let (w,h) = try Self.size(first,orientedWidth,orientedHeight)
      firstSize = (w,h)
      // Downsample at decode time, before constructing a CI graph.
      limit = min(limit,max(w,h))
    }
    try check()
    var image = try decode(limit)
    var overlayPixels = 0
    for (i,s) in steps.enumerated() {
      try check()
      let w = Int(image.extent.width), h = Int(image.extent.height)
      switch s.op {
      case "resize","thumbnail":
        let target: (Int,Int)
        if i == 0, let firstSize { target = firstSize }
        else { target = try Self.size(s,w,h) }
        image = try Self.resized(image,target.0,target.1)
      case "crop":
        let x = s.x ?? 0, y = s.y ?? 0
        guard let a = s.width,let b = s.height,(1...w).contains(a),(1...h).contains(b),
              (0...(w-a)).contains(x),(0...(h-b)).contains(y) else { throw fail("invalid","Crop outside the current canvas") }
        image = image.cropped(to:CGRect(x:x,y:h-y-b,width:a,height:b))
      case "rotate":
        guard let degrees = s.degrees,degrees.isFinite else { throw fail("invalid","Expected rotation in degrees") }
        let angle = degrees.truncatingRemainder(dividingBy:360)
        if angle.truncatingRemainder(dividingBy:90) == 0 {
          switch (Int(angle) + 360) % 360 {
          case 90: image = image.oriented(.right)
          case 180: image = image.oriented(.down)
          case 270: image = image.oriented(.left)
          default: break
          }
        } else {
          let spun = image.transformed(by:CGAffineTransform(rotationAngle: -CGFloat(angle) * .pi / 180))
          image = spun.cropped(to:spun.extent.integral)
        }
      case "flip":
        guard s.axis == "horizontal" || s.axis == "vertical" else { throw fail("invalid","Invalid flip axis") }
        image = image.transformed(by:CGAffineTransform(scaleX:s.axis == "horizontal" ? -1 : 1,y:s.axis == "vertical" ? -1 : 1))
      case "adjust":
        image = try Self.filtered(image,"CIColorControls",["inputBrightness":s.brightness ?? 0,"inputContrast":s.contrast ?? 1,"inputSaturation":s.saturation ?? 1])
        if let v = s.exposure { image = try Self.filtered(image,"CIExposureAdjust",["inputEV":v]) }
        if let v = s.blur { image = try Self.filtered(image,"CIGaussianBlur",["inputRadius":v]) }
        if let v = s.sharpen { image = try Self.filtered(image,"CISharpenLuminance",["inputSharpness":v]) }
      case "filter": image = try Self.filtered(image,s.name ?? "",s.parameters ?? [:])
      case "overlay":
        guard let n = s.slot,n>0,urls.indices.contains(n) else { throw fail("invalid","Missing overlay") }
        let layer = try ImagePipeline(urls[n])
        let a:Int, b:Int
        if s.width != nil || s.height != nil { (a,b) = try Self.size(s,layer.orientedWidth,layer.orientedHeight) }
        else { a = layer.orientedWidth; b = layer.orientedHeight }
        try Self.validate(a,b)
        overlayPixels += a*b
        guard overlayPixels <= 4_194_304,max(a,b)<=2048 else { throw fail("limit","Use smaller overlays") }
        let decoded = try layer.decode(min(max(a,b),max(layer.width,layer.height)))
        image = try Self.composite(Self.resized(decoded,a,b),over:image,s)
      case "watermark":
        let label = try Self.label(s)
        overlayPixels += Int(label.extent.width*label.extent.height)
        guard overlayPixels <= 4_194_304 else { throw fail("limit","Too many watermark pixels") }
        image = try Self.composite(label,over:image,s)
      default: throw fail("invalid","Unknown image step")
      }
      image = try Self.normalized(image)
    }
    try check()
    return try encode(image,url,quality,metadata,check)
  }
}
