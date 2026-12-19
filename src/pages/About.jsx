import Icon from "../components/Icon.jsx";
import PhotoImage from "../components/PhotoImage.jsx";

export default function About({ photos }) {
  const camera = photos.find(photo => photo.id === "photo-0e0c3956ba");
  return (
    <main id="content" tabIndex={-1} className="about-page">
      <div className="shell preface">
        <div className="author-copy">
          <p className="byline">关于镜头手记</p>
          <h1 lang="la">Amor Fati</h1>
          <p className="statement">我来，我见，我按快门。</p>
          <p>记录偶然遇见的光、人和时间。</p>
          <a className="text-link" href="mailto:camerasnowsong@163.com"><Icon name="mail" />camerasnowsong@163.com</a>
        </div>
        {camera && (
          <figure>
            <PhotoImage photo={camera} eager />
            <figcaption>我的第一部相机 <span lang="en">Canon EOS 550D</span></figcaption>
          </figure>
        )}
      </div>
    </main>
  );
}
