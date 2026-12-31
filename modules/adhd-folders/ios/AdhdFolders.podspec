Pod::Spec.new do |s|
  s.name = 'AdhdFolders'
  s.version = '1.0.0'
  s.summary = 'Persistent security-scoped folders'
  s.author = 'ADHDMaxx'
  s.homepage = 'https://github.com/777amp'
  s.platforms = { :ios => '16.4' }
  s.source = { :git => '' }
  s.static_framework = true
  s.swift_version = '5.9'
  s.dependency 'ExpoModulesCore'
  s.library = 'z'
  s.frameworks = 'PDFKit', 'QuickLook', 'CoreImage', 'ImageIO', 'CoreGraphics', 'CoreText', 'UniformTypeIdentifiers'
  s.source_files = '**/*.swift'
end
