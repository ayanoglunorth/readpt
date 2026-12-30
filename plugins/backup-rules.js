// Keeps book text out of Android's cloud backup (the books folder of src/bookFiles.ts, under the app's files dir).
// Words, settings and reading positions are still backed up, and a direct phone-to-phone transfer still copies everything.
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const EXCLUDE = '<exclude domain="file" path="books" />';
const FILES = {
  // Android 12 and later: only the cloud backup is narrowed.
  'data_extraction_rules.xml': `<data-extraction-rules>\n  <cloud-backup>\n    ${EXCLUDE}\n  </cloud-backup>\n</data-extraction-rules>\n`,
  // Android 11 and earlier have one rule set for every backup.
  'backup_rules.xml': `<full-backup-content>\n  ${EXCLUDE}\n</full-backup-content>\n`,
};

module.exports = config => {
  config = withAndroidManifest(config, c => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    app.$['android:dataExtractionRules'] = '@xml/data_extraction_rules';
    app.$['android:fullBackupContent'] = '@xml/backup_rules';
    return c;
  });
  return withDangerousMod(config, ['android', c => {
    const dir = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    fs.mkdirSync(dir, { recursive: true });
    for (const [name, xml] of Object.entries(FILES)) fs.writeFileSync(path.join(dir, name), `<?xml version="1.0" encoding="utf-8"?>\n${xml}`);
    return c;
  }]);
};
