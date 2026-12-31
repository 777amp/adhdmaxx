Pod::Spec.new do |s|
  s.name = 'AdhdSsh'
  s.version = '1.0.0'
  s.summary = 'SSH for mini-apps (russh)'
  s.author = 'ADHDMaxx'
  s.homepage = 'https://github.com/777amp'
  s.platforms = { :ios => '16.4' }
  s.source = { :git => '' }
  s.static_framework = true
  s.swift_version = '5.9'
  s.dependency 'ExpoModulesCore'
  # libgit2 links these system libraries.
  s.libraries = 'z', 'iconv'
  s.frameworks = 'Security', 'CoreFoundation'
  s.source_files = '*.{h,swift}'
  unless File.exist?(File.join(__dir__, 'libadhd_ssh.a'))
    raise 'libadhd_ssh.a is missing: run bash modules/adhd-ssh/build-rust.sh before pod install'
  end
  s.vendored_libraries = 'libadhd_ssh.a'
end
