import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve(process.cwd(), 'android/app/src/main/AndroidManifest.xml');
if (!fs.existsSync(manifestPath)) {
  console.error('Missing AndroidManifest.xml at', manifestPath);
  process.exit(1);
}

let xml = fs.readFileSync(manifestPath, 'utf8');
const metaTag =
  '    <meta-data android:name="tinyshift.notification_sound" android:resource="@raw/audio_notification"/>';

if (!xml.includes('tinyshift.notification_sound')) {
  if (!xml.includes('</application>')) {
    console.error('Could not find </application> in AndroidManifest.xml');
    process.exit(1);
  }
  xml = xml.replace('</application>', `${metaTag}\n  </application>`);
  fs.writeFileSync(manifestPath, xml, 'utf8');
  console.log('Injected @raw/audio_notification reference into AndroidManifest.xml');
} else {
  console.log('AndroidManifest.xml already references @raw/audio_notification');
}
