import Image from "next/image";
import type { Metadata } from "next";
import { SiCss3, SiFramer, SiNextdotjs, SiReact, SiThreedotjs } from "react-icons/si";
import PwScene from "./PwScene";
import PwInteractions from "./PwInteractions";
import PwTransition from "./PwTransition";
import PwBackground from "./PwBackground";
import PwBlackHole from "./PwBlackHole";
import styles from "./pw.module.css";

export const metadata: Metadata = {
  title: "雷绮罗姆 · Nicholas Burkhardt",
  description: "Nicholas 的个人宇宙：创作、前端实验，以及喜欢的动画、音乐与游戏。",
};

const projects = [
  { group: "APPLICATIONS", number: "01", title: "Code-Web", subtitle: "模型应用管理平台", href: "https://timelordregeneration10.github.io/CodeWeb/login", image: "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-project-codeweb.webp", className: "thumbModel", external: true },
  { group: "APPLICATIONS", number: "02", title: "Rem Gallery", subtitle: "以不同方式收藏喜欢的角色", href: "/application/gallery/Rem", image: "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-project-rem-gallery.webp", className: "thumbGallery", external: false },
  { group: "APPLICATIONS", number: "03", title: "生日系列", subtitle: "写给朋友的交互式生日礼物", href: "https://timelord.cn/birthday", image: "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-project-birthday.webp", className: "thumbBirthday", external: true },
  { group: "ATTEMPTS", number: "04", title: "Sticky Studies", subtitle: "纵向滚动与横向叙事的实验", href: "/attempt/sticky", image: "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-project-sticky.webp", className: "thumbSticky", external: false },
  { group: "ATTEMPTS", number: "05", title: "CSS 3D", subtitle: "用 CSS 构建可以触摸的立体空间", href: "https://timelord.cn/css3d", image: "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-project-css3d.webp", className: "thumb3d", external: true },
  { group: "ATTEMPTS", number: "06", title: "Bilibili Top", subtitle: "会跟随光标移动的网页背景", href: "https://timelord.cn/bilibilitop", image: "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-project-motion.webp", className: "thumbMotion", external: true },
];

const animeImages = [
  "kilalabest-home-assets-suki1.webp", "kilalabest-home-assets-suki2.webp", "kilalabest-home-assets-suki3.webp",
  "kilalabest-home-assets-suki4.webp", "kilalabest-home-assets-suki5.webp", "kilalabest-home-assets-suki6.webp",
  "kilalabest-home-assets-suki7.webp", "kilalabest-home-assets-suki8.webp", "kilalabest-home-assets-suki9.webp",
  "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-anime-study-10.png", "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-anime-study-11.png", "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-anime-study-12.png",
  "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-anime-study-13.png", "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-anime-study-14.png", "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-anime-study-15.png",
  "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-anime-study-16.png", "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-anime-study-17.png", "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-anime-study-18.png",
];
const gameImages = [
  ["Hollow Knight", "kilalabest-assets-game-hollowknight.webp"],
  ["Terraria", "kilalabest-assets-game-terreria.webp"],
  ["苍翼：混沌效应", "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-game-blazblue.png"],
  ["神之天平", "kilalabest-assets-game-astlibra.webp"],
  ["Dead Cells", "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-game-deadcells.png"],
  ["心渊梦境", "kilalabest-assets-game-no11.webp"],
  ["Ending Lilies", "kilalabest-assets-game-endinglilies.webp"],
  ["Muse Dash", "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-game-musedash.png"],
  ["Noita", "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-game-noita.png"],
  ["小骨：英雄杀手", "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-game-skul.png"],
];
const technologies = [
  { name: "React", Icon: SiReact },
  { name: "Next.js", Icon: SiNextdotjs },
  { name: "Three.js", Icon: SiThreedotjs },
  { name: "CSS", Icon: SiCss3 },
  { name: "Tween.js", Icon: null },
  { name: "Framer Motion", Icon: SiFramer },
];
const imageBed = "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/";
const resolveImage = (image: string) => image.startsWith("/") || image.startsWith("https://") ? image : `${imageBed}${image}`;

export default function PersonalWebsite() {
  return (
    <main className={styles.page}>
      <PwScene />
      <PwInteractions />
      <header className={styles.nav} data-page-nav>
        <a className={styles.logo} href="#top"><span>R</span> · <span>M</span> · <span>T</span></a>
        <nav aria-label="主导航"><a href="#about">ABOUT</a><a href="#rem">REM</a><a href="#portfolio">PORTFOLIO</a><a href="#hobbies">HOBBIES</a></nav>
        <a className={styles.menuMark} href="#contact" aria-label="联系我">✳</a>
      </header>
      <div className={styles.introJourney} data-pw-intro>
        <PwTransition />
        <section className={styles.hero} id="top" data-pw-hero>
          <div className={styles.heroStage}>
            <div className={styles.heroVisual} aria-hidden="true">
              <Image src="https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-hero-moon.webp" alt="" width={1278} height={1230} priority unoptimized className={styles.heroMoon} />
            </div>
            <div className={styles.heroInner}>
              <h1>雷绮罗姆</h1>
              <p className={styles.roman}>L E I&nbsp; Q I&nbsp; L U O&nbsp; M U</p>
              <p className={styles.heroDesc}>在星辰之间，构建梦与现实的桥梁。<br /><span>Bridging dreams and reality among the stars.</span></p>
              <a className={styles.scrollCue} href="#about"><span>SCROLL TO EXPLORE</span><b aria-hidden="true">↓</b></a>
            </div>
          </div>
        </section>

        <section className={styles.about} id="about">
          <div className={styles.sectionTitle}><span className={styles.sectionNumber}>01 / A LITTLE ABOUT ME</span><h2>ABOUT ME <i>✧</i></h2><small>星辰之间，认识一个热爱创造的人。</small></div>
          <div className={styles.aboutCard}>
            <div className={styles.aboutText}>
              <p className={styles.miniLabel}>Hi, I’m</p>
              <h2>Nicholas<br />Burkhardt<span>.</span></h2>
              <p className={styles.bio}>A front-end engineer with a passion for web animations.</p>
              <div className={styles.copyDivider} aria-hidden="true">✦<span /></div>
              <p className={styles.bioCn}>在技术与想象的边界，让小小的灵感拥有生命。<br />一段代码，一次探索，一个值得停留的世界。</p>
              <a className={styles.outlineLink} href="#portfolio">EXPLORE MY WORK <span>↗</span></a>
            </div>
            <div className={styles.portraitFrame}>
              <div className={styles.portraitHalo} />
              <div className={styles.portraitArt} aria-hidden="true">
                <svg className={styles.portraitClipDefinitions} width="0" height="0">
                  <defs>
                    <clipPath id="pw-wreath-gold-frame" clipPathUnits="objectBoundingBox">
                      <path transform="scale(0.0009765625 0.0006510416667)" d="M548 131 C666 126 770 210 819 260 C891 350 938 513 938 650 C936 772 904 876 838 956 C735 1106 575 1234 426 1222 C341 1223 267 1164 210 1093 C165 1043 130 986 113 937 C91 867 82 792 78 721 C72 643 81 576 98 520 C135 365 212 233 323 167 C400 125 471 120 548 131 Z" />
                    </clipPath>
                  </defs>
                </svg>
                <div className={styles.portraitSceneWindow}>
                  <div className={styles.portraitScene} />
                  <div className={styles.portraitMeteorField}><i /><i /><i /></div>
                </div>
                <Image src="https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-about-celestial-wreath.png" alt="" width={1024} height={1536} sizes="(max-width: 760px) 72vw, 320px" unoptimized className={styles.portraitWreath} />
              </div>
            </div>
          </div>
          <div className={styles.techRow}>
            {technologies.map(({ name, Icon }) => (
              <div className={styles.techBadge} key={name}>
                <span className={styles.techIcon} aria-hidden="true">{Icon ? <Icon size={22} /> : "∿"}</span>
                <span className={styles.techName}>{name}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className={styles.remFeature} id="rem">
        <div className={styles.remSideRail} aria-hidden="true"><span>R</span><span>E</span><span>M</span><i>✧</i></div>
        <div className={styles.remFeatureHead}>
          <div className={styles.remIdentity}><span className={styles.remMark}>RMT</span><span>✧ &nbsp; REM MAI TENSHI</span></div>
          <small>RE:ZERO <i>／</i> REM</small>
        </div>
        <div className={styles.remStage}>
          <div className={styles.remCopy}>
            <p className={styles.remEyebrow}>RE:ゼロから始める異世界生活</p>
            <h2>RMT</h2>
            <p className={styles.remName}>蕾姆 <i>·</i> MY BLUE ANGEL</p>
            <p className={styles.remLine}>我的蓝色天使，<br />永不褪色的星光。</p>
            <p className={styles.remSubline}>My love for Rem, forever eternal,<br />like a star in the universe.</p>
            <div className={styles.remLove}>
              <div><small>LOVE</small><span>THE FIRST LIGHT NEVER FADES</span></div>
              <b>FOREVER</b>
            </div>
          </div>
          <div className={styles.remArtwork} aria-label="雷姆的星夜插画">
            <div className={styles.remHaloOuter} />
            <div className={styles.remOrbitOne} />
            <div className={styles.remGlow} />
            <Image src="https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-rem-feature-portrait-solid-v2.png" alt="蓝发女仆风格角色站在星光中" width={1024} height={1536} sizes="(max-width: 760px) 82vw, 500px" unoptimized className={styles.remFeaturePortrait} />
          </div>
          <div className={styles.remStats}>
            <div className={styles.remSoulFact}><small>LOVE LEVEL <i>／</i> 心之所向</small><b>∞</b><span>ずっと、ずっと。</span><p>Forever, no matter what.<br />I’ll always be by your side.</p></div>
            <div className={styles.remHeartRate}>
              <div><small>HEART RATE <i>／</i> BPM</small><b>10000<sup>+</sup></b></div>
              <svg viewBox="0 0 260 54" role="img" aria-label="持续跳动的心电图">
                <defs>
                  <linearGradient id="rem-heart-scan" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0" stopColor="#9caeff" stopOpacity="0" /><stop offset=".5" stopColor="#ffc7f0" /><stop offset="1" stopColor="#9caeff" stopOpacity="0" /></linearGradient>
                </defs>
                <path d="M0 28h38l7-5 7 11 9-21 9 32 10-21 7 4h28l7-6 7 10 8-18 9 28 10-21 7 7h28l7-5 6 8 9-16 8 25 9-16 8 5h37" fill="none" stroke="#d5a2cb" strokeOpacity=".72" strokeWidth="1.1" strokeLinejoin="round" />
                <path className={styles.remHeartSweep} pathLength="1000" d="M0 28h38l7-5 7 11 9-21 9 32 10-21 7 4h28l7-6 7 10 8-18 9 28 10-21 7 7h28l7-5 6 8 9-16 8 25 9-16 8 5h37" fill="none" stroke="url(#rem-heart-scan)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>ALWAYS BEATING FOR YOU</span>
            </div>
            <div className={styles.remSoulFact}><small>SOUL LINK <i>／</i> 魂の絆</small><b>CONNECTED</b><span>いつも、心のそばに。</span></div>
          </div>
        </div>
        <div className={styles.remQuote}><h3>爱你，胜过全世界。</h3><p>この想いは、星空よりも深く。</p><small>This feeling transcends even the stars.</small></div>
        <div className={styles.remBottomOrnament} aria-hidden="true"><span /><i>✦</i><span /></div>
        <button className={styles.remAwaken} type="button" data-cosmic-trigger aria-pressed="false">
          <span data-awaken-icon aria-hidden="true">✦</span><span data-awaken-label>AWAKEN THE NEBULA</span>
        </button>
      </section>

      <section className={styles.portfolio} id="portfolio">
        <PwBackground chapter="portfolio" />
        <Image
          src="https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-portfolio-flower-frame.png"
          alt=""
          aria-hidden="true"
          width={2172}
          height={724}
          sizes="100vw"
          unoptimized
          className={styles.portfolioFloral}
        />
        <div className={styles.sectionTitle}><span className={styles.sectionNumber}>02 / SELECTED WORKS</span><h2>PORTFOLIO <i>✧</i></h2><small>作品集</small></div>
        <div className={styles.sectionIntro}><p>代码构建世界，创意连接未来。</p><span>Building the digital universe, one line at a time.</span></div>
        {["APPLICATIONS", "ATTEMPTS"].map((group) => <div className={styles.projectGroup} key={group}>
          <div className={styles.groupHead}><div><span>✧ &nbsp; {group}</span><small>{group === "APPLICATIONS" ? "完整项目" : "实验性尝试"}</small></div><span>03 SELECTED PROJECTS</span></div>
          <div className={styles.projectGrid}>
            {projects.filter((project) => project.group === group).map((project) => <a className={styles.projectCard} href={project.href} key={project.number} target={project.external ? "_blank" : undefined} rel={project.external ? "noreferrer" : undefined}>
              <div className={styles.projectThumb}>
                <Image src={project.image} alt="" fill sizes="(max-width: 760px) 30vw, (max-width: 1100px) 28vw, 360px" unoptimized className={styles.projectPreview} />
              </div>
              <div className={styles.projectInfo}><div><h3>{project.title}</h3><p>{project.subtitle}</p></div><span className={styles.cardArrow}>↗</span></div>
              <div className={styles.projectTags}><span>{group === "APPLICATIONS" ? "WEB APPLICATION" : "CREATIVE EXPERIMENT"}</span><i /></div>
            </a>)}
          </div>
        </div>)}
      </section>

      <section className={styles.hobbies} id="hobbies">
        <PwBackground chapter="hobbies" />
        <div className={`${styles.sectionTitle} ${styles.hobbySectionTitle}`}>
          <span className={styles.sectionNumber}>03 / LITTLE THINGS I LOVE</span><h2>HOBBIES <i>✧</i></h2>
          <small>热爱是永不熄灭的星光。</small>
        </div>

        <div className={styles.hobbyBlock}>
          <div className={styles.hobbyAside}><span className={styles.hobbyNumber}>01</span><h3>ANIME<br />COLLECTION</h3><p>Stories I return to, characters that stay with me.</p><a href="https://anilist.co/user/NicholasBurkhardt/animelist" target="_blank" rel="noreferrer">MY ANILIST ↗</a></div>
          <div className={styles.animeGrid}>
            <div className={styles.animeMeta}><span>ANIME & ILLUSTRATION</span><span>{animeImages.length} VISUAL NOTES</span></div>
            {animeImages.map((image, index) => <div className={styles.animeCard} key={image}><Image src={resolveImage(image)} alt={index < 9 ? `Nicholas 动画收藏 ${index + 1}` : `原创动漫氛围插画 ${index + 1}`} width={260} height={360} sizes="(max-width: 760px) 30vw, (max-width: 1020px) 25vw, 180px" unoptimized={!image.startsWith("/")} /><span>{String(index + 1).padStart(2, "0")}</span></div>)}
          </div>
        </div>

        <div className={`${styles.hobbyBlock} ${styles.musicBlock}`} id="music">
          <div className={styles.hobbyAside}><span className={styles.hobbyNumber}>02</span><h3>MUSIC<br />ON REPEAT</h3><p>Headphones on; a different world on.</p><a href="https://music.163.com/#/user/home?id=479983448" target="_blank" rel="noreferrer">NETEASE MUSIC ↗</a></div>
          <div className={styles.musicCards}>
            <a href="https://music.163.com/#/user/home?id=479983448" target="_blank" rel="noreferrer" className={styles.musicCard}><span className={styles.musicCover}><Image src="https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-music-night-rooftop.webp" alt="星夜下的音乐灵感" fill sizes="180px" unoptimized /></span><small>ON ROTATION</small><b>Favorite songs</b><span>J-POP · VOCALOID</span></a>
            <a href="https://music.163.com/#/user/home?id=479983448" target="_blank" rel="noreferrer" className={styles.musicCard}><span className={styles.musicCover}><Image src="https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-music-vocalist.webp" alt="Eve 音乐氛围插画" fill sizes="240px" unoptimized /></span><small>FAVORITE ARTIST</small><b>Eve</b><span>JAPANESE ROCK</span></a>
            <a href="https://music.163.com/#/user/home?id=479983448" target="_blank" rel="noreferrer" className={styles.musicCard}><span className={styles.musicCover}><Image src="https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-music-night-city.webp" alt="夜色城市中的音乐灵感" fill sizes="180px" unoptimized /></span><small>ALWAYS PLAYING</small><b>THE BOOK</b><span>YOASOBI · ALBUM</span></a>
          </div>
        </div>

        <div className={`${styles.hobbyBlock} ${styles.gamesBlock}`}>
          <div className={styles.hobbyAside}><span className={styles.hobbyNumber}>03</span><h3>GAME<br />WORLDS</h3><p>One more run. One more little adventure.</p></div>
          <div className={styles.gameShelf}>
            <div className={styles.gameGrid} id="pw-game-shelf" tabIndex={0} aria-label="游戏收藏，可以左右滚动">{gameImages.map(([name, image]) => <div className={styles.gameCard} key={name}><Image src={resolveImage(image)} alt={name} width={280} height={180} sizes="(max-width: 760px) 30vw, 130px" unoptimized={!image.startsWith("/")} /><span>{name}</span></div>)}</div>
            <div className={styles.shelfControls}><span>{gameImages.length} WORLDS TO GET LOST IN</span><button type="button" data-game-step="-1" aria-label="上一组游戏" aria-controls="pw-game-shelf">←</button><button type="button" data-game-step="1" aria-label="下一组游戏" aria-controls="pw-game-shelf">→</button></div>
          </div>
        </div>

        <div className={`${styles.hobbyBlock} ${styles.doodleBlock}`}>
          <div className={styles.hobbyAside}><span className={styles.hobbyNumber}>04</span><h3>DOODLES<br />& DRAWING</h3><p>Little marks made between everything else.</p><a href="/drawing/graffiti">VISIT THE GALLERY ↗</a></div>
          <div className={styles.doodleGallery} aria-label="绘画与涂鸦">
            <Image src="https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-doodle-sketch-collage-v2.png" alt="九张蓝灰色铅笔手稿错落拼贴，包含人物、猫、花枝与月夜风景" width={1536} height={1024} sizes="(max-width: 760px) 100vw, (max-width: 1100px) 75vw, 880px" unoptimized className={styles.doodleArt} />
          </div>
        </div>
      </section>

      <footer className={styles.footer} id="contact">
        <PwBlackHole />
        <div className={styles.footerStar} aria-hidden="true">✦</div><p>THANK YOU FOR VISITING</p><h2>感谢你的停留。</h2><span className={styles.footerInvitation}>Let’s build something beautiful together.</span>
        <div className={styles.footerLinks}>
          <a href="https://github.com/Timelordregeneration10" target="_blank" rel="noreferrer">
            <span className={styles.footerIcon} aria-hidden="true"><svg className={styles.footerGithub} viewBox="0 0 24 24"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.31-3.76-1.31-.5-1.28-1.23-1.62-1.23-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.14 1.71 1.14 1 .1.76 2.02 3.2 1.5.1-.72.39-1.21.7-1.49-2.47-.28-5.07-1.24-5.07-5.52 0-1.22.44-2.22 1.14-3-.12-.28-.5-1.42.11-2.96 0 0 .93-.3 3.08 1.14a10.7 10.7 0 0 1 5.6 0c2.14-1.45 3.07-1.14 3.07-1.14.61 1.54.23 2.68.11 2.96.71.78 1.14 1.78 1.14 3 0 4.29-2.6 5.23-5.08 5.5.4.35.75 1.03.75 2.08v3.08c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z" /></svg></span>
            <small>GITHUB</small>
          </a>
          <a href="mailto:3497049745@qq.com">
            <span className={styles.footerIcon} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3.5 5.5h17a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 17V7a1.5 1.5 0 0 1 1.5-1.5Z" /><path d="m3 7 9 6.5L21 7" /></svg></span>
            <small>SAY HELLO</small>
          </a>
          <a href="#top">
            <span className={styles.footerIcon} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 19V5m-6 6 6-6 6 6" /></svg></span>
            <small>BACK TO THE SKY</small>
          </a>
        </div>
        <small>© NICHOLAS BURKHARDT · MADE WITH CURIOSITY AND A LITTLE STARLIGHT</small>
      </footer>
    </main>
  );
}
