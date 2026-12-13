const $ = (id) => document.getElementById(id),
  dialog = $("scanner"),
  video = dialog.querySelector("video"),
  status = $("status"),
  file = $("file"),
  result = $("result"),
  open = $("open"),
  copy = $("copy");
let worker,
  stream,
  timer,
  generation = 0,
  canvas,
  context,
  href;
function release() {
  ++generation;
  clearTimeout(timer);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
  video.hidden = true;
  worker?.terminate();
  worker = canvas = context = null;
}
function reset() {
  release();
  result.textContent = "";
  href = "";
  open.hidden = copy.hidden = true;
  return generation;
}
function failed(message) {
  release();
  status.textContent = message;
}
function show(s) {
  release();
  status.textContent = "已识别，请核对内容";
  result.textContent = s;
  copy.hidden = false;
  try {
    const url = new URL(/^www\./i.test(s) ? "https://" + s : s);
    if (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    ) {
      href = url.href;
      open.hidden = false;
      status.textContent = "即将访问的域名：" + url.host;
    }
  } catch {}
}
function frame(source, w, h, token, photo = false) {
  if (token !== generation) return;
  const next = () => frame(video, video.videoWidth, video.videoHeight, token);
  if (!w || !h || (!photo && video.readyState < 2)) {
    timer = setTimeout(next, 200);
    return;
  }
  try {
    if (!worker) {
      worker = new Worker("./decode.js");
      worker.onerror = () => failed("识别组件不可用，请刷新重试");
      worker.onmessage = (e) => {
        if (token !== generation) return;
        if (e.data) show(e.data);
        else if (photo) failed("未识别到二维码，请换一张清晰的图片");
        else timer = setTimeout(next, 160);
      };
      canvas = document.createElement("canvas");
      context = canvas.getContext("2d", { willReadFrequently: true });
    }
    const k = Math.min(1, (photo ? 1600 : 800) / Math.max(w, h)),
      a = Math.max(1, Math.round(w * k)),
      b = Math.max(1, Math.round(h * k));
    if (canvas.width !== a || canvas.height !== b) {
      canvas.width = a;
      canvas.height = b;
    }
    context.drawImage(source, 0, 0, a, b);
    const { data } = context.getImageData(0, 0, a, b);
    worker.postMessage({ data, w: a, h: b }, [data.buffer]);
  } catch {
    failed("识别失败，请重新选择图片或开启相机");
  }
}
export async function start() {
  const token = reset();
  status.textContent = "正在请求相机权限…";
  try {
    const s = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
    if (token !== generation || !dialog.open) {
      s.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = s;
    video.srcObject = s;
    video.hidden = false;
    await video.play();
    if (token !== generation) return;
    status.textContent = "将二维码对准相机";
    frame(video, video.videoWidth, video.videoHeight, token);
  } catch {
    if (token === generation) failed("相机不可用，请检查权限或选择图片");
  }
}
$("camera").onclick = start;
$("photo").onclick = () => file.click();
file.onchange = async () => {
  const image = file.files[0];
  file.value = "";
  if (!image || !dialog.open) return;
  const token = reset();
  status.textContent = "正在本机识别…";
  const objectUrl = URL.createObjectURL(image);
  try {
    const img = new Image();
    img.src = objectUrl;
    await img.decode();
    frame(img, img.naturalWidth, img.naturalHeight, token, true);
  } catch {
    if (token === generation) failed("无法打开这张图片");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};
open.onclick = () => {
  if (href) window.open(href, "_blank", "noopener,noreferrer");
  dialog.close();
};
copy.onclick = async () => {
  const s = result.textContent;
  try {
    await navigator.clipboard.writeText(s);
    status.textContent = "已复制";
  } catch {
    prompt("请复制内容", s);
  }
};
dialog.onclose = reset;
window.addEventListener("pagehide", reset);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && dialog.open) failed("扫码已暂停，点击相机继续");
});
