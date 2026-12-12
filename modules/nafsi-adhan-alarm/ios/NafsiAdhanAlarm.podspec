Pod::Spec.new do |s|
  s.name = 'NafsiAdhanAlarm'
  s.version = '1.0.0'
  s.summary = 'Native Adhan Alarm & AlarmKit bridge for Nafsi'
  s.license = 'MIT'
  s.author = 'Nafsi'
  s.homepage = 'https://nafsi.app'
  s.platforms = { :ios => '16.4' }
  s.swift_version = '5.9'
  s.source = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.{h,m,swift}'
end
