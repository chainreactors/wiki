// 画布的帧率：加入我们和博客头条共用。只管量，降不降、降多少由各自决定
// 凑够四分之一秒、至少三帧才下结论，去掉最慢的几帧再平均：偶尔卡一下不算，每帧都卡一定算，一帧要半秒也算
export function pace() {
  let list = [], sum = 0, skip = 2, flat = 0, was = 0;
  return {
    beat: 16.7, // 正常该是每帧多少毫秒
    // 刚回到画面、刚换过清晰度：头几帧还是旧的，不算
    reset(n = 2) { list = []; sum = 0; skip = n; },
    // 每画一帧报一次间隔，返回这一段平均每帧多少毫秒；还没凑够就返回 0
    frame(ms) {
      if (skip > 0) { skip--; return 0; } list.push(ms); sum += ms; if (sum < 260 || list.length < 3) return 0;
      const a = list.sort((x, y) => x - y), cut = a.length >> 2, b = a.slice(cut, a.length - Math.max(1, cut)), span = sum; list = []; sum = 0; this.span = span; return b.reduce((x, y) => x + y, 0) / b.length;
    },
    // 慢了的时候问一句。连着降了两次还是整整三十帧，那是浏览器在省电（手机低电量），不是显卡慢，清晰度该还回去
    thrift(m) { const same = Math.abs(m - 33.4) < 1.2 && Math.abs(m - was) < 1.2; flat = same ? flat + 1 : 0; was = m; if (flat < 2) return false; flat = 0; this.beat = 33.4; return true; },
    smooth() { flat = was = 0; },
  };
}
// 编译交出去就走。问“编完了吗”不用等显卡；浏览器不支持这一问时只能当它编完了，取结果的那一下会停一停
export const compiled = (gl, khr, p) => !khr || gl.getProgramParameter(p, khr.COMPLETION_STATUS_KHR);
// 等页面先露面、能滚能点了，再去碰显卡。在后台打开的标签页，等人看到它才开始
export const later = f => requestAnimationFrame(() => setTimeout(f));
