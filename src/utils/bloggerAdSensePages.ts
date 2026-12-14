export interface BloggerAdSensePageDraft {
  id: string;
  title: string;
  view: string;
  html: string;
}

export function buildBloggerAdSensePages(
  blogspotOrigin = 'https://jeestudios.blogspot.com',
): BloggerAdSensePageDraft[] {
  const origin = (blogspotOrigin || 'https://jeestudios.blogspot.com').trim().replace(/\/+$/, '');
  return [
    {
      id: 'page-about',
      title: 'About JEESTUDIO',
      view: 'about',
      html: `<p><strong>JEESTUDIO</strong> is an independent digital study library curated for Class 11th, Class 12th, and 12th+ JEE Main and JEE Advanced aspirants across India.</p>
<p>We organize syllabus-aligned Physics, Chemistry, and Mathematics resources—including standard reference book guides, year-wise 2024–2026 January and April shift solved PYQs, NTA pattern mock papers, chapter notes, and formula sheets.</p>
<p><a href="${origin}/?view=about">Open interactive About page in JEESTUDIO Library →</a></p>`,
    },
    {
      id: 'page-editorial-policy',
      title: 'Editorial Policy & Academic Review Standards',
      view: 'editorial-policy',
      html: `<p>Every study guide, formula card, and PYQ paper published on JEESTUDIO undergoes a structured syllabus check against the official NTA JEE Main 2026 and IIT JEE Advanced syllabi.</p>
<ul>
<li><strong>Official Answer Verification:</strong> All 2024–2026 shift PYQs are cross-checked with final NTA and IIT answer keys.</li>
<li><strong>Deleted Topic Filtering:</strong> Off-syllabus topics are flagged so students maximize marks per revision hour.</li>
<li><strong>Continuous Corrections:</strong> Students can report any typo to <a href="mailto:webpro.devolopers@gmail.com">webpro.devolopers@gmail.com</a>.</li>
</ul>
<p><a href="${origin}/?view=editorial-policy">View interactive Editorial Policy →</a></p>`,
    },
    {
      id: 'page-privacy-policy',
      title: 'Privacy Policy & Google AdSense Cookie Notice',
      view: 'privacy-policy',
      html: `<p>JEESTUDIO respects student privacy. Account profiles, saved bookmarks, and download history are stored securely for your Study Locker.</p>
<h2>Advertising, Third-Party Cookies &amp; Google AdSense</h2>
<p>Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to JEESTUDIO or other websites. Google's use of advertising cookies enables it and its partners to serve ads based on visits to this site and other sites on the Internet.</p>
<p>Users may opt out of personalized advertising by visiting <a href="https://adssettings.google.com" rel="noopener noreferrer" target="_blank">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices/" rel="noopener noreferrer" target="_blank">AboutAds.info</a>.</p>
<p><a href="${origin}/?view=privacy-policy">Read full Privacy Policy in JEESTUDIO →</a></p>`,
    },
    {
      id: 'page-terms',
      title: 'Terms and Conditions of Use',
      view: 'terms',
      html: `<p>By accessing JEESTUDIO (${origin}), you agree to use all curated study notes, formula sheets, and solved archives strictly for personal non-commercial educational exam preparation.</p>
<p><a href="${origin}/?view=terms">Read full Terms and Conditions →</a></p>`,
    },
    {
      id: 'page-disclaimer',
      title: 'Educational Disclaimer & DMCA Copyright Policy',
      view: 'disclaimer',
      html: `<p>JEESTUDIO is an independent educational portal and is not affiliated with, endorsed by, or connected to the National Testing Agency (NTA), IITs, or JEE Apex Board.</p>
<p>For copyright or DMCA takedown requests, email <a href="mailto:webpro.devolopers@gmail.com">webpro.devolopers@gmail.com</a> with the exact URL and proof of ownership for prompt review within 48 hours.</p>
<p><a href="${origin}/?view=disclaimer">Read full Disclaimer &amp; DMCA Policy →</a></p>`,
    },
    {
      id: 'page-contact',
      title: 'Contact JEESTUDIO',
      view: 'contact',
      html: `<p>Reach the JEESTUDIO Academic &amp; Editorial team at <a href="mailto:webpro.devolopers@gmail.com">webpro.devolopers@gmail.com</a> for PDF requests, academic corrections, or takedown notices.</p>
<p><a href="${origin}/?view=contact">Open Contact page in JEESTUDIO →</a></p>`,
    },
  ];
}
