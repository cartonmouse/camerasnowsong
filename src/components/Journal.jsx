export function Signature() {
  return (
    <a href="#/" className="brand" aria-label="镜头手记首页">
      <img src={import.meta.env.BASE_URL + "journal-mark.svg"} alt="" width="36" height="36" />
      镜头手记
    </a>
  );
}
