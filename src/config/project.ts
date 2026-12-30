// Who made the game and where it lives, for the credits (ui/screens/credits.ts), and where the page looks whether a newer version is out (app/release.ts).
// The upgrade lives in a fork of the original (s1974565/Ashen-Night): the newest version and the page it points to are this one's.
const REPOSITORY = 'https://github.com/sigco3111/Ashen-Night';

export const PROJECT = {
  author: 'Jinyoung Jeong',
  thanks: ['Arcalive 리젠트'], // who helped with their feedback, as they call themselves, in every language alike
  repository: REPOSITORY,
  play: 'https://sigco3111.github.io/Ashen-Night/play/ashen-night.html', // always the newest version
  license: { name: 'PolyForm Noncommercial 1.0.0', address: `${REPOSITORY}/blob/main/LICENSE.md` },
  notices: `${REPOSITORY}/blob/main/THIRD_PARTY_NOTICES.md`,
  uses: ['three.js', 'inkjs', 'Pretendard', 'Noto Serif KR'],
};

export const RELEASE = {
  // names the version that is out (`version`): main gets one commit per version. This host lets a page from anywhere read it, one that was opened from the disk too
  source: 'https://raw.githubusercontent.com/sigco3111/Ashen-Night/main/package.json',
  wait: 5, // s until the page stops waiting for it
};
