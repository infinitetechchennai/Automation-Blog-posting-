const fs = require('fs');
const path = require('path');

function updateServices() {
  const aiPath = path.join(__dirname, '../services/aiService.js');
  let aiCode = fs.readFileSync(aiPath, 'utf8');

  // Clean scoped Inter Regular typography, with rules that remove the laptop bg image and 50px curved card
  const rawCss = `
.elementor-1135 .elementor-element-ecea80e, .dynamic-blog { background-image: none !important; background-color: #ffffff !important; min-height: auto !important; padding: 10px 0 !important; }
.elementor-shape.elementor-shape-top, .elementor-shape-top, .elementor-shape, [data-settings*="shape_divider_top"] > .elementor-shape { display: none !important; height: 0 !important; visibility: hidden !important; }
.elementor-element-4e902328, .dynamic-blog > .e-con-child { --border-radius: 0px !important; border-radius: 0px !important; box-shadow: none !important; background: transparent !important; padding: 0 !important; }
.wp-article-inter-regular, .wp-article-inter-regular * { box-sizing: border-box !important; font-family: "Inter", sans-serif !important; }
.wp-article-inter-regular { width: 100% !important; color: #334155 !important; font-size: 16px !important; line-height: 1.8 !important; font-weight: 400 !important; }
.wp-article-inter-regular p { font-size: 16px !important; line-height: 1.8 !important; color: #334155 !important; margin: 0 0 20px 0 !important; font-weight: 400 !important; }
.wp-article-inter-regular h2 { font-size: 24px !important; font-weight: 700 !important; line-height: 1.35 !important; color: #0f172a !important; margin: 40px 0 16px 0 !important; }
.wp-article-inter-regular h3 { font-size: 18px !important; font-weight: 600 !important; line-height: 1.4 !important; color: #0f172a !important; margin: 28px 0 12px 0 !important; }
.wp-article-inter-regular a { color: #008080 !important; font-weight: 600 !important; text-decoration: underline !important; text-underline-offset: 3px !important; }
.wp-article-inter-regular a:hover { color: #005959 !important; }
.wp-article-inter-regular a.external-link { color: #008080 !important; font-weight: 600 !important; text-decoration: underline !important; }
.wp-article-inter-regular ul, .wp-article-inter-regular ol { margin: 0 0 22px 0 !important; padding-left: 24px !important; color: #334155 !important; }
.wp-article-inter-regular li { font-size: 16px !important; line-height: 1.75 !important; margin-bottom: 8px !important; font-weight: 400 !important; color: #334155 !important; }
.wp-article-inter-regular table { width: 100% !important; border-collapse: collapse !important; margin: 24px 0 !important; background: #ffffff !important; }
.wp-article-inter-regular th { background: #f8fafc !important; color: #0f172a !important; font-weight: 600 !important; padding: 12px 16px !important; border: 1px solid #e2e8f0 !important; text-align: left !important; }
.wp-article-inter-regular td { padding: 12px 16px !important; border: 1px solid #e2e8f0 !important; color: #334155 !important; line-height: 1.6 !important; }
`.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();

  // Find style injection in aiService.js
  const aiStyleRegex = /\/\/ K\. Editorial Typography[\s\S]*?html = fontHeader \+ '\\n' \+ html \+ '\\n' \+ fontFooter;[\s\S]*?\}/;
  const newAiStyleCode = `// K. Clean Inter Regular Typography & Removal of bg/hero design
  if (!html.includes('infinitetech-theme-override')) {
    const fontHeader = \`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"><style class="infinitetech-theme-override">\${${JSON.stringify(rawCss)}}</style><div class="wp-article-inter-regular">\`;
    const fontFooter = '</div>';
    html = fontHeader + '\\n' + html + '\\n' + fontFooter;
  }`;

  aiCode = aiCode.replace(aiStyleRegex, newAiStyleCode);

  // 2. Remove all injected design components (executiveCard, tocCard, ctaBanner, cluster) from aiService.js
  const layoutOldRegex = /\/\/ B\. Modern Minimalist Tech Overview Card[\s\S]*?\/\/ --- STRICT INTERNAL & EXTERNAL LINKING COMPLIANCE ---/;
  const layoutNewCode = `// D. Clean Table Formatting
  html = html.replace(/<table[^>]*>([\\s\\S]*?)<\\/table>/gi, (tableMatch, tableBody) => {
    let styledBody = tableBody
      .replace(/<th([^>]*)>/gi, '<th$1 style="background: #f8fafc; color: #0f172a; font-weight: 600; text-align: left; padding: 12px 16px; border: 1px solid #e2e8f0; font-size: 14px;">')
      .replace(/<td([^>]*)>/gi, '<td$1 style="padding: 12px 16px; border: 1px solid #e2e8f0; color: #334155; line-height: 1.6; font-size: 14.5px;">');

    return \`\\n<div style="overflow-x: auto; margin: 24px 0;">\\n  <table style="width: 100%; border-collapse: collapse; background: #ffffff;">\\n    \${styledBody}\\n  </table>\\n</div>\\n\`;
  });

  // --- STRICT INTERNAL & EXTERNAL LINKING COMPLIANCE ---`;

  aiCode = aiCode.replace(layoutOldRegex, layoutNewCode);
  fs.writeFileSync(aiPath, aiCode, 'utf8');

  // Update wordpressService.js
  const wpPath = path.join(__dirname, '../services/wordpressService.js');
  let wpCode = fs.readFileSync(wpPath, 'utf8');

  const wpStyleRegex = /\/\/ Enforce Clean Inter Regular Typography[\s\S]*?cleanContent = fontHeader \+ '\\n' \+ cleanContent \+ '\\n<\/div>';[\s\S]*?\}/;
  const newWpStyleCode = `// Enforce Clean Inter Regular Typography & Removal of bg/hero design
  if (!cleanContent.includes('infinitetech-theme-override')) {
    const fontHeader = \`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"><style class="infinitetech-theme-override">\${${JSON.stringify(rawCss)}}</style><div class="wp-article-inter-regular">\`;
    cleanContent = fontHeader + '\\n' + cleanContent + '\\n</div>';
  }`;

  wpCode = wpCode.replace(wpStyleRegex, newWpStyleCode);

  // In wordpressService.js, only attach featured media if explicitly set
  const featuredMediaRegex = /\/\/ Ensure Featured Image is uploaded and attached[\s\S]*?console\.warn\(\`\[WordPress Service\] Auto featured image upload skipped:\`, uploadErr\.message\);[\s\S]*?\}[\s\S]*?\}/;
  const newFeaturedMediaCode = `// Only attach featured media if explicitly provided (do not force hero image upload)
  if (postJob.featuredMediaId) {
    payload.featured_media = postJob.featuredMediaId;
  }`;

  wpCode = wpCode.replace(featuredMediaRegex, newFeaturedMediaCode);
  fs.writeFileSync(wpPath, wpCode, 'utf8');
}

updateServices();
console.log('Successfully removed all custom design boxes, removed hero image auto-upload, and removed curved bg design.');
