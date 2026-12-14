export const BLOGSPOT_FAVICON_PATH = '/assets/aistudio/Favicon_4ba78456.png';

export function buildBloggerThemeXml(serverOrigin: string): string {
  const cleanOrigin = (serverOrigin || 'https://jeestudio-backend.onrender.com').replace(/\/+$/, '');
  const faviconUrl = `${cleanOrigin}${BLOGSPOT_FAVICON_PATH}`;

  return `<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE html>
<html b:css='false' b:js='false' class='scroll-smooth dark' expr:dir='data:blog.languageDirection' lang='en' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>
  <head>
    <meta charset='UTF-8'/>
    <meta content='width=device-width, initial-scale=1.0' name='viewport'/>
    <link crossorigin='anonymous' href='${cleanOrigin}' rel='preconnect'/>
    <link href='${cleanOrigin}' rel='dns-prefetch'/>
    <b:if cond='data:blog.pageType == &quot;index&quot; and data:blog.searchQuery == &quot;&quot; and data:blog.searchLabel == &quot;&quot;'>
      <link as='script' crossorigin='anonymous' href='${cleanOrigin}/blogspot-embed.js' rel='preload'/>
    </b:if>
    <b:include data='blog' name='all-head-content'/>
    <link href='${faviconUrl}' rel='icon' sizes='any' type='image/png'/>
    <link href='${faviconUrl}' rel='shortcut icon' type='image/png'/>
    <link href='${faviconUrl}' rel='apple-touch-icon'/>
    <title><data:blog.pageTitle/></title>
    <b:if cond='data:blog.pageType == &quot;index&quot; and data:blog.searchQuery == &quot;&quot; and data:blog.searchLabel == &quot;&quot;'>
      <meta content='Download JEE Main &amp; Advanced books, 2024-2026 Jan &amp; Apr shift solved PYQs, subject-wise PCM notes, sample papers, and formula cards PDF on JEESTUDIO.' name='description'/>
      <meta content='JEESTUDIO, JEE Main 2026 PYQ PDF, JEE Main 2025 2024 Jan April shift solved PDF, JEE Advanced solved PDF, JEE Physics Chemistry Mathematics notes' name='keywords'/>
      <meta content='index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' name='robots'/>
      <meta content='website' property='og:type'/>
      <meta content='JEESTUDIO' property='og:site_name'/>
      <meta content='JEE Books, PYQs, Notes &amp; Formula Cards PDF | JEESTUDIO' property='og:title'/>
      <meta content='Download verified JEE Main &amp; Advanced study PDFs across Physics, Chemistry, and Mathematics: H.C. Verma, I.E. Irodov, 2024-2026 solved PYQs, notes, and formula cards.' property='og:description'/>
      <meta content='${cleanOrigin}/src/assets/images/hero_orange_study_hub_1797075223398.jpg' property='og:image'/>
      <meta content='summary_large_image' name='twitter:card'/>
      <meta content='JEE Books, PYQs, Notes &amp; Formula Cards PDF | JEESTUDIO' name='twitter:title'/>
      <meta content='Download verified JEE Main &amp; Advanced study PDFs across Physics, Chemistry, and Mathematics.' name='twitter:description'/>
      <meta content='${cleanOrigin}/src/assets/images/hero_orange_study_hub_1797075223398.jpg' name='twitter:image'/>
      <script type='application/ld+json'>
        {
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "EducationalOrganization",
              "name": "JEESTUDIO",
              "url": "https://jeestudios.blogspot.com/",
              "email": "webpro.devolopers@gmail.com",
              "description": "Independent JEE Main and JEE Advanced study archive for Physics, Chemistry, and Mathematics PDFs, 2024-2026 solved PYQs, notes, and formula cards."
            },
            {
              "@type": "WebSite",
              "name": "JEESTUDIO",
              "url": "https://jeestudios.blogspot.com/"
            }
          ]
        }
      </script>
    </b:if>
    <meta content='#120F0D' name='theme-color'/>
    <link href='https://fonts.googleapis.com' rel='preconnect'/>
    <link crossorigin='anonymous' href='https://fonts.gstatic.com' rel='preconnect'/>
    <link href='https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700&amp;family=JetBrains+Mono:wght@400;500&amp;family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap' media='print' onload="this.media='all'" rel='stylesheet'/>
    <noscript>
      <link href='https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700&amp;family=JetBrains+Mono:wght@400;500&amp;family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap' rel='stylesheet'/>
    </noscript>
    <script type='text/javascript'>
      //<![CDATA[
      (function () {
        try {
          var saved = localStorage.getItem('jeestudio_theme');
          var m = document.querySelector('meta[name="theme-color"]');
          if (saved === 'light') {
            document.documentElement.classList.remove('dark');
            if (m) m.setAttribute('content', '#FFFBF7');
          } else {
            document.documentElement.classList.add('dark');
            if (m) m.setAttribute('content', '#120F0D');
          }
        } catch (e) {}
      })();
      //]]>
    </script>
    <b:skin><![CDATA[
      html, body {
        margin: 0;
        padding: 0;
        min-height: 100%;
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        background-color: #120F0D;
        color: #F5F0EB;
      }
      html:not(.dark) body {
        background-color: #FFFBF7;
        color: #1C1917;
      }
      .jeestudio-ads-slot {
        max-width: 1280px;
        margin: 0 auto;
        padding: 8px 16px;
        text-align: center;
      }
      .jeestudio-boot-shell {
        max-width: 1200px;
        margin: 0 auto;
        padding: 36px 24px 64px;
      }
      .jeestudio-boot-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-bottom: 24px;
        border-bottom: 1px solid rgba(254, 215, 170, 0.16);
      }
      .jeestudio-boot-hero {
        margin-top: 40px;
        max-width: 680px;
      }
      .jeestudio-boot-kicker {
        font-size: 12px;
        font-weight: 600;
        color: #FB923C;
        margin: 0 0 12px;
      }
      .jeestudio-boot-title {
        font-family: 'Bricolage Grotesque', system-ui, sans-serif;
        font-size: clamp(2rem, 4vw, 3.1rem);
        font-weight: 700;
        line-height: 1.08;
        margin: 0 0 14px;
      }
      .jeestudio-boot-copy {
        font-size: 15px;
        line-height: 1.6;
        opacity: 0.8;
        margin: 0 0 24px;
      }
      .jeestudio-boot-pill {
        display: inline-block;
        padding: 10px 18px;
        border-radius: 14px;
        background: #EA580C;
        color: #FFFFFF;
        font-size: 13px;
        font-weight: 600;
      }
      .jeestudio-blog-shell {
        max-width: 920px;
        margin: 0 auto;
        padding: 24px 20px 64px;
        line-height: 1.7;
      }
      .jeestudio-blog-topbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 14px 20px;
        border-bottom: 1px solid #352C26;
      }
      .jeestudio-blog-brand {
        font-family: 'Bricolage Grotesque', sans-serif;
        font-weight: 800;
        font-size: 20px;
        text-decoration: none;
        color: inherit;
      }
      .jeestudio-blog-brand span {
        color: #EA580C;
      }
      .jeestudio-blog-cta {
        display: inline-block;
        padding: 9px 16px;
        border-radius: 10px;
        background: #EA580C;
        color: #FFFFFF;
        font-size: 13px;
        font-weight: 600;
        text-decoration: none;
      }
      .jeestudio-post-card {
        padding: 24px 0;
        border-bottom: 1px solid #352C26;
      }
      .jeestudio-post-title {
        font-family: 'Bricolage Grotesque', sans-serif;
        font-size: 28px;
        line-height: 1.25;
        margin: 0 0 10px;
      }
      .jeestudio-post-title a {
        color: inherit;
        text-decoration: none;
      }
      .jeestudio-post-meta {
        font-size: 12px;
        opacity: 0.75;
        margin-bottom: 16px;
      }
      .jeestudio-post-body img {
        max-width: 100%;
        height: auto;
        border-radius: 12px;
      }
    ]]></b:skin>
  </head>
  <body class='bg-[#FFFBF7] text-[#1C1917] dark:bg-[#120F0D] dark:text-[#F5F0EB] antialiased'>
    <!-- Native Blogger AdSense Top Slot (configure via Blogger -> Layout) -->
    <div class='jeestudio-ads-slot'>
      <b:section id='adsense-top' maxwidgets='2' showaddelement='yes'/>
    </div>

    <!-- Mount full interactive JEESTUDIO app on Blogspot homepage & ?view= routes -->
    <b:if cond='data:blog.pageType == &quot;index&quot; and data:blog.searchQuery == &quot;&quot; and data:blog.searchLabel == &quot;&quot;'>
      <div id='root'>
        <div class='jeestudio-boot-shell'>
          <div class='jeestudio-boot-nav'>
            <span class='jeestudio-blog-brand'>JEE<span>STUDIO</span></span>
            <span class='jeestudio-boot-pill'>Initializing Library...</span>
          </div>
          <div class='jeestudio-boot-hero'>
            <p class='jeestudio-boot-kicker'>Free JEE Study Library · Main &amp; Advanced (PCM)</p>
            <h1 class='jeestudio-boot-title'>JEE Main &amp; Advanced Books, PYQs, Notes &amp; Formula Cards PDF</h1>
            <p class='jeestudio-boot-copy'>Verified Physics, Chemistry, and Mathematics PDFs: H.C. Verma, I.E. Irodov, 2024-2026 solved PYQs, subject notes, and formula sheets.</p>
            <p style='font-size:13px;line-height:1.8;opacity:0.85;'>
              <a href='/?view=pyq-2026-jan' style='color:#FB923C;margin-right:14px;'>2026 Jan PYQs</a>
              <a href='/?view=pyq-2026-apr' style='color:#FB923C;margin-right:14px;'>2026 Apr PYQs</a>
              <a href='/?view=pyq-2025-jan' style='color:#FB923C;margin-right:14px;'>2025 Jan PYQs</a>
              <a href='/?view=electrostatics' style='color:#FB923C;margin-right:14px;'>Electrostatics Guide</a>
              <a href='/?view=about' style='color:#FB923C;margin-right:14px;'>About</a>
              <a href='/?view=editorial-policy' style='color:#FB923C;margin-right:14px;'>Editorial Policy</a>
              <a href='/?view=privacy-policy' style='color:#FB923C;margin-right:14px;'>Privacy Policy</a>
              <a href='/?view=terms' style='color:#FB923C;margin-right:14px;'>Terms</a>
              <a href='/?view=disclaimer' style='color:#FB923C;margin-right:14px;'>Disclaimer</a>
              <a href='/sitemap.xml' style='color:#FB923C;'>Sitemap</a>
            </p>
          </div>
        </div>
      </div>
      <script crossorigin='anonymous' defer='defer' src='${cleanOrigin}/blogspot-embed.js'></script>
    <b:else/>
      <!-- Native Blogger SEO Articles, Search Archive & Pages (full HTML + AdSense) -->
      <header class='jeestudio-blog-topbar'>
        <a class='jeestudio-blog-brand' expr:href='data:blog.homepageUrl'>JEE<span>STUDIO</span></a>
        <a class='jeestudio-blog-cta' expr:href='data:blog.homepageUrl'>Open Study PDF Library</a>
      </header>
      <main class='jeestudio-blog-shell'>
        <b:section id='main' showaddelement='yes'>
          <b:widget id='Blog1' locked='false' title='Blog Posts' type='Blog' version='1'>
            <b:includable id='main' var='top'>
              <b:loop values='data:posts' var='post'>
                <article class='jeestudio-post-card'>
                  <h1 class='jeestudio-post-title'>
                    <a expr:href='data:post.url'><data:post.title/></a>
                  </h1>
                  <div class='jeestudio-post-meta'>
                    <data:post.timestamp/>
                  </div>
                  <div class='jeestudio-post-body'>
                    <data:post.body/>
                  </div>
                </article>
              </b:loop>
            </b:includable>
          </b:widget>
        </b:section>
      </main>
    </b:if>

    <!-- Native Blogger AdSense Bottom Slot (configure via Blogger -> Layout) -->
    <div class='jeestudio-ads-slot'>
      <b:section id='adsense-bottom' maxwidgets='2' showaddelement='yes'/>
    </div>
  </body>
</html>
`;
}
