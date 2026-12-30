Pod::Spec.new do |s|
  s.name = 'AdhdBackground'
  s.version = '1.0.0'
  s.summary = 'Starts React Native on background launches'
  s.author = 'ADHDMaxx'
  s.homepage = 'https://github.com/777amp'
  s.platforms = { :ios => '16.4' }
  s.source = { :git => '' }
  s.static_framework = true
  s.swift_version = '5.9'
  s.dependency 'Expo'
  s.dependency 'ExpoModulesCore'
  s.dependency 'React-RCTAppDelegate'
  s.source_files = '**/*.swift'
end
