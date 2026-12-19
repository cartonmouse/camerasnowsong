import Icon from "./Icon.jsx";
import { Signature } from "./Journal.jsx";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell colophon">
        <Signature />
        <div className="credit">
          <p>© {new Date().getFullYear()} camerasnowsong. <span lang="en">All photographs and text are reserved.</span></p>
          <p>未经许可，请勿转载、复制、改作或用于商业用途。</p>
        </div>
        <a className="contact" href="mailto:camerasnowsong@163.com"><Icon name="mail" />联系我</a>
        <button className="return-top" onClick={() => {
          window.scrollTo(0, 0);
          document.querySelector("header .brand").focus({ preventScroll: true });
        }} aria-label="回到顶部" title="回到顶部">
          <Icon name="up" />
        </button>
      </div>
    </footer>
  );
}
