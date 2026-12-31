Pod::Spec.new do |s|
  s.name = 'RideNative'
  s.version = '1.1.0'
  s.summary = 'Ride: rádio Bluetooth, viagens em segundo plano e CarPlay'
  s.license = { :type => 'UNLICENSED' }
  s.homepage = 'https://ride.app'
  s.author = 'Ride'
  s.source = { :git => 'https://ride.app/none.git', :tag => s.version.to_s }
  s.source_files = 'ios/Sources/**/*.swift'
  s.ios.deployment_target = '14.0'
  s.dependency 'Capacitor'
  s.swift_version = '5.9'
  s.frameworks = 'CoreLocation', 'CoreMotion', 'AVFoundation', 'CarPlay', 'UserNotifications', 'Vision'
end
