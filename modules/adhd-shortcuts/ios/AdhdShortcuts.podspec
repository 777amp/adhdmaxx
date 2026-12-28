Pod::Spec.new do |s|
  s.name = 'AdhdShortcuts'
  s.version = '1.0.0'
  s.summary = 'Hand-off between the Run Script intent and JavaScript'
  s.author = 'ADHDMaxx'
  s.homepage = 'https://github.com/777amp'
  s.platforms = { :ios => '16.4' }
  s.source = { :git => '' }
  s.static_framework = true
  s.swift_version = '5.9'
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
