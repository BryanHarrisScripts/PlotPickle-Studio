import { PUBLIC_DOWNLOAD_RELEASE, PUBLIC_PREVIEW_TAG, STUDIO_RELEASE } from './release.mjs';

const slackIcon = `<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="1em" height="1em" style="vertical-align:-.12em">
  <path fill="#e01e5a" d="M5.04 15.16a2.52 2.52 0 1 1-2.52-2.52h2.52v2.52Zm1.27 0a2.52 2.52 0 0 1 5.04 0v6.32a2.52 2.52 0 0 1-5.04 0v-6.32Z"/>
  <path fill="#36c5f0" d="M8.83 5.04a2.52 2.52 0 1 1 2.52-2.52v2.52H8.83Zm0 1.27a2.52 2.52 0 0 1 0 5.04H2.52a2.52 2.52 0 0 1 0-5.04h6.31Z"/>
  <path fill="#2eb67d" d="M18.96 8.83a2.52 2.52 0 1 1 2.52 2.52h-2.52V8.83Zm-1.27 0a2.52 2.52 0 0 1-5.04 0V2.52a2.52 2.52 0 0 1 5.04 0v6.31Z"/>
  <path fill="#ecb22e" d="M15.17 18.96a2.52 2.52 0 1 1-2.52 2.52v-2.52h2.52Zm0-1.27a2.52 2.52 0 0 1 0-5.04h6.31a2.52 2.52 0 0 1 0 5.04h-6.31Z"/>
</svg>`;
const githubIcon = `<svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" style="vertical-align:-.12em">
  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38l-.01-1.49c-2.23.48-2.7-.94-2.7-.94-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.81.06 1.23.83 1.23.83.71 1.22 1.87.87 2.33.67.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.67 7.67 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.18c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/>
</svg>`;
export const slackLink = `<a href="https://join.slack.com/t/plotpicklestudio/shared_invite/zt-4jeulmp4h-fV7f8ix5PKn29pmDnYA2Zg" rel="noreferrer">${slackIcon} Slack</a>`;

export const sharedFooter = `
<style>
.pp-shared-footer {
  box-sizing: border-box;
  width: 100%;
  padding: 2.25rem 1rem 1.5rem;
  border-top: 1px solid currentColor;
  text-align: center;
  font: inherit;
  color: inherit;
}
.pp-shared-footer__brand { margin: 0 0 .4rem; font-size: 1.35rem; font-weight: 700; }
.pp-shared-footer__tagline { margin: 0 0 1.25rem; }
.pp-shared-footer nav { display: flex; justify-content: center; flex-wrap: wrap; gap: .3rem 1rem; margin: .5rem auto; }
.pp-shared-footer a { color: inherit; text-decoration: underline; text-underline-offset: .2em; display: inline-block; padding: .45rem .15rem; }
.pp-shared-footer a:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.pp-shared-footer__meta { margin: 1rem 0 0; font-size: .875rem; }
.pp-shared-footer__version { margin: .25rem 0 0; font-size: .875rem; }
</style>
<footer class="pp-shared-footer" aria-label="PlotPickle Studio footer">
  <p class="pp-shared-footer__brand">PlotPickle Studio</p>
  <p class="pp-shared-footer__tagline">Your story. Your decisions. Your cut.</p>
  <nav aria-label="PlotPickle navigation">
    <a href="https://plotpickle.com/">Website</a>
    <a href="__PP_APP_LAUNCH__">PlotPickle Studio __STUDIO_RELEASE__</a>
    <a href="https://github.com/BryanHarrisScripts/PlotPickle-Studio">${githubIcon} GitHub</a>
    ${slackLink}
  </nav>
  <nav aria-label="Studio __STUDIO_RELEASE__ developer preview downloads">
    <a href="__ASSETS__PlotPickle-Studio-__PUBLIC_RELEASE__.zip">Portable ZIP v__PUBLIC_RELEASE__ (preview)</a>
    <a href="__ASSETS__SHA256SUMS.txt">Portable checksum</a>
    <a href="__ASSETS__PlotPickle-Studio-__PUBLIC_RELEASE__-cloud-install-kit-preview.zip">Cloud setup ZIP v__PUBLIC_RELEASE__ (preview)</a>
    <a href="__ASSETS__SHA256SUMS-cloud-install-kit-preview.txt">Cloud checksum</a>
  </nav>
  <nav aria-label="Support and policies">
    <a href="https://plotpickle.com/support/">Support</a>
    <a href="https://plotpickle.com/privacy/">Privacy</a>
    <a href="https://plotpickle.com/terms/">Terms</a>
    <a href="https://plotpickle.com/legal/">Licence</a>
  </nav>
  <p class="pp-shared-footer__meta">© 2026 PlotPickle · Independent creative project</p>
  <p class="pp-shared-footer__version">PlotPickle release v__STUDIO_RELEASE__ · <a href="https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/tag/__PUBLIC_PREVIEW_TAG__">Developer preview notes</a> · <a href="https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases">Release history</a></p>
  <p class="pp-shared-footer__version">Setup on a new independent account still needs verification.</p>
</footer>
`.trim().replaceAll('__STUDIO_RELEASE__', STUDIO_RELEASE)
  .replaceAll('__PUBLIC_RELEASE__', PUBLIC_DOWNLOAD_RELEASE)
  .replaceAll('__ASSETS__', 'https://github.com/BryanHarrisScripts/PlotPickle-Studio/releases/download/'+PUBLIC_PREVIEW_TAG+'/')
  .replaceAll('__PUBLIC_PREVIEW_TAG__', PUBLIC_PREVIEW_TAG);
