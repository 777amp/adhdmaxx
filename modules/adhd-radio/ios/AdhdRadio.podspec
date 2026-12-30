Pod::Spec.new do |s|
  s.name = 'AdhdRadio'
  s.version = '1.0.0'
  s.summary = 'Bluetooth LE and local network for mini-apps'
  s.author = 'ADHDMaxx'
  s.homepage = 'https://github.com/777amp'
  s.platforms = { :ios => '16.4' }
  s.source = { :git => '' }
  s.static_framework = true
  s.swift_version = '5.9'
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
