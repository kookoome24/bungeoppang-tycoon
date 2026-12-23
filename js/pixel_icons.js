/* =========================================================
   js/pixel_icons.js — 이모지 → 도트 아이콘 (스타일 가이드 v1)
   ---------------------------------------------------------
   게임 글자 속 이모지(🐟 🪙 🔒 …)를 같은 규칙의 도트 아이콘으로 바꿔 줍니다.
   - 아이콘 한 장 = 10×10칸 (가운데 8×8칸에 색을 칠하면 외곽선은 자동)
   - 외곽선은 공통 짙은 갈색, 빛은 왼쪽 위
   - 화면 글자에 이모지가 들어오면 알아서 <img class="pxi"> 로 바뀜
   - 캔버스에 글자를 쓸 때는 PXI.fillText(ctx, 글자, x, y)
   ========================================================= */
const PXI = (() => {
  const PAL = {
    o: '#3a2418', L: '#fffbea', l: '#efe0c0',
    R: '#e2483a', r: '#a82a2a', Q: '#f58a70',
    N: '#f08a3b', n: '#b85a22', M: '#ffbe78',
    Y: '#f6c64a', y: '#c8901e', Z: '#fff0a0',
    G: '#5cb04a', g: '#2f7a3a', H: '#9fdc78',
    B: '#4a8ad8', b: '#2a5a9a', C: '#9ad0f4',
    T: '#6ad0d0', t: '#3a8a9a',
    P: '#9a6ad0', p: '#5e3a8a', U: '#c8a8ec',
    K: '#f08aa8', k: '#c0507a', J: '#ffc8d8',
    F: '#d8924a', f: '#a0602a', E: '#f2c27a',
    W: '#8a5a34', w: '#5a3a20',
    S: '#a8a8b8', s: '#6a6a80', X: '#dcdce6',
    A: '#f6c8a0', a: '#d89a72', D: '#4a4058'
  };

  // 얼굴 공통 틀 (눈·입만 바꿔 끼움)
  const face = (eyes, m1, m2, top = 'Y', sh = 'y', hi = 'Z') => {
    const t = (s) => s.replace(/Y/g, top).replace(/y/g, sh).replace(/Z/g, hi);
    return [t('..ZYYY..'), t('.ZYYYYy.'), t(eyes[0]), t(eyes[1]), t('YYYYYYYy'), t(m1), t(m2), t('..yyyy..')];
  };

  // ---------- 아이콘 그림 (8×8, 외곽선 자동) ----------
  const ICONS = {
    '🐟': ['........', '.EEEF..F', 'EoEFFFFF', 'EEFFFfF.', 'EFFFFfF.', 'FFFFfFFF', '.ffff..F', '........'],
    '🥞': ['..YYYY..', 'EEYZYEEE', 'ffffYfff', 'EEEEEEEE', 'ffffffff', 'EEEEEEEE', 'ffffffff', '........'],
    '🐙': ['..QRRR..', '.QRRRRR.', '.RoRRoR.', '.RRRRRR.', '.RRrrRR.', 'RRRRRRRR', 'RRrRRrRR', 'R.R..R.R'],
    '🍦': ['...LL...', '..LLLl..', '.LLLLLl.', '.llllll.', '.EFEFEF.', '..FEFE..', '...EF...', '........'],
    '🍢': ['...EE...', '..EEff..', '..oooo..', '..FEFF..', '..FFff..', '..oooo..', '..LLLl..', '...ww...'],
    '🪙': ['..ZYYY..', '.ZLYYYy.', 'ZYYyYYYy', 'ZYYyYYYy', 'YYYyYYyy', 'YYYyYYyy', '.YYYYyy.', '..yyyy..'],
    '🚚': ['........', 'LLLLl...', 'LLLLlNN.', 'LLLLlCbN', 'LLLLlNNN', 'NNNNNNNN', '.DD..DD.', '........'],
    '🧊': ['.LLCCCC.', 'LLCCCCCB', 'LCCCCCCB', 'CCCCCCCB', 'CCCCCCBB', 'CCCCCCBB', 'CCCCBBBB', '.BBBBBB.'],
    '🫘': ['.Rrr....', 'Rrrrw...', 'rrrw.Rr.', '.ww.Rrrw', '...Rrrrw', '...rrrrw', '....rww.', '........'],
    '🍕': ['EEEEEEEE', 'ffffffff', '.YRYYRY.', '.YYYYYY.', '..YYRY..', '..YYYy..', '...YY...', '........'],
    '🫖': ['...ss...', '..XSSs..', 'X.XSSSs.', 'XXXSSSsS', '.XSSSSsS', '.SSSSSsS', '.SSSSss.', '..ssss..'],
    '🔘': ['..XXXX..', '.XLLLLX.', 'XLLDDLLs', 'XLDDDDLs', 'XLDDDDLs', 'XLLDDLLs', '.sLLLLs.', '..ssss..'],
    '📦': ['EEEllEEE', 'FFFllFFF', 'oooooooo', 'FFFFFFFF', 'FFFFFFFf', 'FFFFFFff', 'FFFFFFff', 'ffffffff'],
    '🌾': ['...ZY...', '..ZYYy..', '..YyYy..', '..ZYyY..', '..YyYy..', '...Yy...', '...y.y..', '...y....'],
    '🍯': ['..FFFF..', '.FFFFFf.', '..NNNN..', '.NMNNNn.', 'NMLLLLNn', 'NNLYYLNn', 'NNLLLLNn', '.NNNNnn.'],
    '🥛': ['XXXXXXXX', 'XCCCCCCX', '.LLLLLl.', '.LLLLLl.', '.LLLLLl.', '..LLLl..', '..LLLl..', '..LLll..'],
    '📖': ['.gggggg.', '.gHGGGg.', '.gLLLLg.', '.gGGGGg.', '.gLLLGg.', '.gGGGGg.', '.gLLGGg.', '.gggggg.'],
    '🍮': ['..ffff..', '.fFFFFf.', '.ZZYYYy.', '.ZYYYYy.', 'ZYYYYYYy', 'ZYYYYYyy', 'YYYYYyyy', 'llllllll'],
    '💡': ['..ZZYY..', '.ZLZYYY.', '.ZZYYYy.', '.ZYYYyy.', '..YYyy..', '...SS...', '..XSSs..', '...ss...'],
    '🍓': ['.G.GG.G.', '..GGGG..', 'QRRRRRRr', 'QZRRZRRr', 'RRRZRRZr', '.RZRRZr.', '..RRRr..', '...rr...'],
    '🪵': ['........', '........', 'WWWWWEE.', 'WwWWEFFE', 'WWWwEFfE', 'WwWWEFFE', 'wwwwwEE.', '........'],
    '🛒': ['S.......', '.SXXXXXS', '.SsSsSsS', '..SXXXXS', '..SsSsS.', '..SSSSS.', '..D..D..', '........'],
    '🍧': ['..JJKK..', '.JKKKKk.', 'JKKKKKkk', 'LLLLLLLl', '.CCCCCB.', '.CCCCBB.', '..CCBB..', '..BBBB..'],
    '🦐': ['....MNN.', '...MNNoN', '..MNNNN.', '.MNNNn..', '.NNnn...', 'NNn.....', 'NnN.....', 'n.n.....'],
    '👆': ['...A....', '...A....', '...AAAA.', '.A.AaAaA', '.AAAAAAA', '.AAAAAAa', '..AAAAa.', '..aaaa..'],
    '👋': ['.A.A.A..', '.A.A.A..', '.AAAAA.A', '.AAAAAAA', '.AAAAAAa', '.AAAAAa.', '..AAAa..', '...aa...'],
    '👍': ['...A....', '...AA...', '..AAA...', 'AAAAAAA.', 'AAAAAAAa', 'aAAAAAAa', 'aAAAAAa.', '.aaaaa..'],
    '🍈': ['..HHGG..', '.HHGHGg.', 'HGHGGHGg', 'GHGGHGGg', 'GGHGGHgg', 'GGGHGggg', '.GGgggg.', '..gggg..'],
    '🍫': ['FWWwFWWw', 'WWWwWWWw', 'wwwwwwww', 'FWWwFWWw', 'WWWwWWWw', 'wwwwwwww', 'RRRRRRRR', 'rrrrrrrr'],
    '🎨': ['.EEEEE..', 'EREBEEE.', 'EEEEEEE.', 'EYE..EEE', 'EEE..GEE', 'EEKEEEEE', '.EEEEEEf', '..ffff..'],
    '⏰': ['.R....R.', '..RRRR..', '.RLLoLR.', 'RLLLoLLr', 'RLLLooLr', 'RLLLLLLr', '.RLLLLr.', '.r....r.'],
    '🏖': ['..RLRR..', '.RLRLRL.', 'RLRLRLRL', '...w....', '...w....', '...w....', 'EEEwEEEE', 'EEEEEEEE'],
    '🚨': ['........', '..QRRr..', '.QLRRRr.', '.QRRRRr.', '.RRRRRr.', 'XXXXXXXs', 'SSSSSSSs', 'ssssssss'],
    '🌙': ['..ZYYY..', '.ZYYy...', 'ZYYy....', 'ZYYy....', 'ZYYy....', 'ZYYyy...', '.YYyyyy.', '..yyyy..'],
    '🗑': ['...ss...', 'XXXXXXXs', '.XSsSsS.', '.XSsSsS.', '.XSsSsS.', '.XSsSsS.', '.XSsSss.', '..ssss..'],
    '🥢': ['.E...E..', '.E...E..', '.F...F..', '.F...F..', '.F...F..', '.F...F..', '.f...f..', '.f...f..'],
    '🔧': ['.....X.X', '....XS.s', '....XSSs', '...XSss.', '..XSs...', '.XSs....', 'XSs.....', 'ss......'],
    '🅿': ['CBBBBBBB', 'BLLLLBBb', 'BLBBBLBb', 'BLLLLBBb', 'BLBBBBBb', 'BLBBBBBb', 'BBBBBBBb', 'bbbbbbbb'],
    '📍': ['..QRRR..', '.QLRRRr.', '.QRRRRr.', '.RRRRRr.', '..RRRr..', '...Rr...', '...Rr...', '....r...'],
    '⛽': ['RRRRR...', 'RLLLr...', 'RLLLrX..', 'RRRRr.X.', 'RRRRr.X.', 'RRRRr.X.', 'RRRRrXX.', 'rrrrr...'],
    '🏠': ['...RR...', '..RRRr..', '.RRRRRr.', 'RRRRRRRr', '.LLLLLl.', '.LWWLCl.', '.LWwLLl.', '.lWwlll.'],
    '⏳': ['WWWWWWWW', '.XYYYYs.', '..XYYs..', '...Xs...', '...Xs...', '..XLLs..', '.XYYYYs.', 'WWWWWWWW'],
    '⚡': ['....ZY..', '...ZY...', '..ZY....', '.ZYYYYy.', '....Yy..', '...Yy...', '..Yy....', '.y......'],
    '🥣': ['........', '........', 'llllllll', 'LLLLLLLl', 'BBBBBBBb', '.LLLLLl.', '..llll..', '...ss...'],
    '✅': ['HHHHHHHG', 'HGGGGGLG', 'HGGGGLLg', 'GLGGLLGg', 'GLLLLGGg', 'GGLLGGGg', 'GGGGGGGg', 'gggggggg'],
    '🔥': ['...N....', '...NN...', '..NNN.N.', '.NNYNNN.', '.NYYYNN.', 'RNYZZYNR', 'RNYZZYNR', '.RNNNNR.'],
    '🔒': ['..SSSS..', '.S....S.', '.S....S.', 'ZYYYYYYY', 'ZYYooYYy', 'YYYooYYy', 'YYYYYYyy', 'yyyyyyyy'],
    '🔓': ['..SSSS..', '.S....S.', '.S......', '.S......', 'HGGGGGGG', 'HGGooGGg', 'GGGGGGgg', 'gggggggg'],
    '🧾': ['.LLLLLL.', '.LssssL.', '.LLLLLl.', '.LssLLl.', '.LLLLLl.', '.LsssLl.', '.LLLLLl.', '.L.L.L..'],
    '🗺': ['CCCCGGGG', 'CCCGGHGG', 'CCGGGGGg', 'CGGGRGGg', 'CGGRRRGg', 'CCGGRGgg', 'CCCGGggC', 'CCCCggCC'],
    '🏫': ['...YY...', '..RRRR..', '.RRRRRR.', 'LLLLLLLL', 'LCLLLCLl', 'LLLWWLLl', 'LCLWWLCl', 'llllllll'],
    '🏢': ['.XXXXXs.', '.XCXCXs.', '.XXXXXs.', '.XCXCXs.', '.XXXXXs.', '.XCXCXs.', '.XXWWXs.', '.XXWWXs.'],
    '🏦': ['...ll...', '..lLLl..', '.lLLLLl.', 'LLLLLLLL', 'LsLLsLLs', 'LsLLsLLs', 'LsLLsLLs', 'llllllll'],
    '🍂': ['......N.', '....NNN.', '..NMNNn.', '.NMNNnN.', '.NNNnNN.', '.NNnNNn.', '..nNNn..', '.n......'],
    '💰': ['..fFFf..', '...ff...', '..EEEF..', '.EEYYFF.', 'EEYyYFFf', 'EEYYYFFf', 'EFFFFFff', '.ffffff.'],
    '👑': ['........', 'Y..YY..Y', 'YY.YY.YY', 'ZYYYYYYy', 'ZYRYYBYy', 'ZYYYYYYy', 'yyyyyyyy', '........'],
    '⭐': ['...ZY...', '...ZY...', 'ZZZZYYYY', '.ZYYYYy.', '..YYYy..', '.YYYyyy.', '.Yy..yy.', 'Yy....yy'],
    '👤': ['..wwww..', '..wAAa..', '..AAAa..', '...aa...', '.BBBBBb.', 'BBBBBBbb', 'BBBBBBbb', 'bbbbbbbb'],
    '👥': ['.ww..ww.', '.AA..AA.', '.Aa..Aa.', '........', 'NNNNBBBB', 'NNNNBBBb', 'NNNnBBbb', 'nnnnbbbb'],
    '♻': ['..HHGG..', '.HLLLLG.', 'HLGGGGLg', 'GLGGGLLL', 'GLGGGGLg', 'LLLGGGLg', '.LGGLLg.', '..gggg..'],
    '💳': ['........', 'BBBBBBBB', 'DDDDDDDD', 'BBBBBBBB', 'BYYBBBBB', 'BBBBLLLb', 'bbbbbbbb', '........'],
    '🙂': face(['ZYoYYoYy', 'YYoYYoYy'], 'YoYYYYoy', '.YooooY.'),
    '😢': face(['ZYoYYoYy', 'YYoYYoYy'], 'YCooooYy', '.oYYYYo.'),
    '😤': face(['ZoYYYYoy', 'YYoYYoYy'], 'YYYooYYy', '.YYYYyy.'),
    '😍': face(['ZRRYRRYy', 'YYRYYRYy'], 'YoYYYYoy', '.YooooY.'),
    '😡': face(['QrQQQQrr', 'QQrQQrQr'], 'QQrrrrQr', '.rQQQQr.', 'R', 'r', 'Q'),
    '😋': face(['ZYoYYoYy', 'YYoYYoYy'], 'YoYYYYoy', '.YoKKoY.'),
    '🥶': face(['CLoCCoCb', 'CCoCCoCb'], 'CoLoLoCb', '.CCCCbb.', 'C', 'b', 'L'),
    '💨': ['........', '....LL..', 'll.LLLLl', '...LLLLl', 'll..lll.', '........', '..ll....', '........'],
    '🛣': ['..sLss..', '..ssss..', '.ssLLss.', '.ssssss.', '.ssLLss.', 'ssssssss', 'sssLLsss', 'ssssssss'],
    '🌸': ['...JK...', '..JKKk..', 'JJ.KK.Kk', 'JKKYYKKk', 'KKKYyKkk', '.KKKKKk.', '.Kk..Kk.', '.k....k.'],
    '🎶': ['...UPPPP', '...PpppP', '...P...P', '...P...P', '.UPP.UPP', 'PPPp.PPp', '.pp...p.', '........'],
    '🛌': ['........', 'W.......', 'WA......', 'WLLBBBBB', 'WLLBBBBb', 'WWWWWWWW', 'W......W', '........'],
    '🎒': ['...ww...', '..NNNN..', '.NMNNNn.', '.NNNNNn.', '.nnnnnn.', '.NNYNNn.', '.NNNNNn.', '.nnnnnn.'],
    '⚠': ['...YY...', '...YY...', '..YooY..', '..YooY..', '.YYooYY.', '.YYYYYY.', 'YYYooYYY', 'yyyyyyyy'],
    '🍵': ['........', '........', 'GGGGGGGG', 'LLLLLLLl', 'LLGLLGLl', 'LLLLLLLl', '.LLLLLl.', '..llll..'],
    '🥄': ['.....XX.', '....XLLs', '....XLLs', '.....ss.', '....s...', '...s....', '..s.....', '.s......'],
    '📂': ['........', 'YYY.....', 'YyyYYYYY', 'ZZZZZZZY', 'ZYYYYYYy', 'ZYYYYYYy', 'YYYYYYyy', 'yyyyyyyy'],
    '🌧': ['..XLL...', '.XLLLLL.', 'XLLLLLLl', 'llllllll', '........', '.B..B..B', '........', 'B..B..B.'],
    '🌨': ['..XLL...', '.XLLLLL.', 'XLLLLLLl', 'llllllll', '........', '.C..C..C', '........', 'C..C..C.'],
    '⛈': ['..SSS...', '.SXSSSS.', 'SSSSSSSs', 'ssssssss', '...YY...', '..YY....', '...YY...', '..Y.....'],
    '🌤': ['........', '....ZYY.', '...ZYYYy', '..LLLYYy', '.LLLLLy.', 'LLLLLLLl', 'llllllll', '........'],
    '☔': ['...PP...', '.UUPPPp.', 'UPPPPPPp', 'p.p..p.p', '....w...', '....w...', '.w..w...', '..ww....'],
    '🍀': ['.HG..HG.', 'HGGggGGg', '.GGGGGg.', '..GGGg..', '.HGGGGg.', 'HGGggGGg', '.gg.wgg.', '....w...'],
    '🔄': ['..CCBB..', '.CLLLLB.', 'CLBBBBLb', 'BLBBBLLL', 'BLBBBBLb', 'LLLBBBLb', '.LBBLLb.', '..bbbb..'],
    '🚘': ['........', '..BBBB..', '.BCCCCb.', 'BBBBBBBb', 'BZBBBBZb', 'bbbbbbbb', 'DD....DD', '........'],
    '🏮': ['...ww...', '.YYYYYY.', 'QRRRRRRr', 'QRRRRRRr', 'RRRRRRRr', 'RRRRRRrr', '.YYYYYY.', '...YY...'],
    '🧤': ['..MNNN..', '.MNNNNn.', 'NNMNNNn.', 'NNNNNNn.', '.NNNNNn.', '.NNNNnn.', '.LLLLLl.', '.llllll.'],
    '💼': ['...ww...', '..w..w..', 'WWWWWWWW', 'WFWWWWWw', 'wwwYYwww', 'WWWWWWWw', 'WWWWWWww', 'wwwwwwww'],
    '🍳': ['........', '.ssss...', 'sLLLLs..', 'sLYYLsww', 'sLYYLs..', 'sLLLLs..', '.ssss...', '........'],
    '🪣': ['..ssss..', '.s....s.', 'XXXXXXXs', '.XSSSSs.', '.XSSSSs.', '..XSSs..', '..ssss..', '........'],
    '📡': ['..XX....', '.XLLX...', 'XLLLLX..', 'XLLLLLs.', '.XLLLss.', '..sss.s.', '....s...', '...sss..'],
    '🔊': ['...S....', '..SS..B.', 'SSSS.B..', 'SSSS.B.B', 'SSSS.B.B', 'SSSS.B..', '..SS..B.', '...S....'],
    '🔉': ['...S....', '..SS....', 'SSSS.B..', 'SSSS..B.', 'SSSS..B.', 'SSSS.B..', '..SS....', '...S....'],
    '🔇': ['...S....', '..SS....', 'SSSS.R.R', 'SSSS..R.', 'SSSS.R.R', 'SSSS....', '..SS....', '...S....'],
    '🧱': ['RRRlRRRl', 'llllllll', 'RlRRRlRR', 'llllllll', 'RRRlRRRl', 'llllllll', 'RlRRRlRR', 'llllllll'],
    '🚀': ['...XX...', '..XLLs..', '..XCCs..', '..XLLs..', '..XLLs..', '.RXLLsR.', '.R.NN.R.', '...YY...'],
    '✏': ['...KK...', '...XX...', '...YZ...', '...YZ...', '...YZ...', '...YZ...', '...EE...', '...ww...'],
    '🖍': ['...rr...', '...RQ...', '...RQ...', '...LL...', '...RQ...', '...RQ...', '...RR...', '...r....'],
    '🖌': ['......WW', '.....WW.', '....WW..', '...Xs...', '..XKK...', '.KKK....', 'KKK.....', 'K.......'],
    '🚫': ['..RRRR..', '.RRRRRR.', 'RRRLLLRR', 'RRLRLLRR', 'RRLLRLRR', 'RRLLLRRR', '.RRRRRR.', '..RRRR..'],
    '❌': ['QR....RR', 'RRR..RRR', '.RRRRRR.', '..RRRR..', '..RRRR..', '.RRRRRR.', 'RRR..RRR', 'RR....Rr'],
    '❓': ['..RRRR..', '.RR..RR.', '.....RR.', '....RR..', '...RR...', '...RR...', '........', '...RR...'],
    '💖': ['.JK..KK.', 'JLKKKKKk', 'JKKKKKKk', 'KKKKKKKk', '.KKKKKk.', '..KKKk..', '...Kk...', '........'],
    '🧭': ['..YYYY..', '.YLLRLy.', 'YLLLRLLy', 'YLLRRLLy', 'YLLSSLLy', 'YLLSLLLy', '.yLSLLy.', '..yyyy..'],
    '⏸': ['........', '.ss..ss.', '.ss..ss.', '.ss..ss.', '.ss..ss.', '.ss..ss.', '.ss..ss.', '........'],
    '🌴': ['..GGG...', '.GHGGGG.', 'GG.W.GGg', 'G..W...g', '...W....', '...W....', '..WW....', 'EEEEEEEE'],
    '📢': ['......N.', '....NNN.', 'XSNNNNMN', 'XSNNNNMN', 'XSNNNNMN', '....NNN.', '......N.', '..s.....'],
    '🦋': ['KK....KK', 'KJKwwKJK', 'KKKwwKKK', '.KKwwKK.', '.PPwwPP.', 'PUPwwPUP', 'PP.ww.PP', '...ww...'],
    '🛞': ['..DDDD..', '.DDSSDD.', 'DDSXXSDD', 'DSXssXSD', 'DSXssXSD', 'DDSXXSDD', '.DDSSDD.', '..DDDD..'],
    '🚰': ['XXXXX...', '..X.....', 'SSSSSSs.', 'SSSSSSSs', '.....SSs', '......B.', '......B.', '........'],
    '✂': ['.X....X.', '.XX..XX.', '..XXXX..', '...ss...', '..s..s..', 'RRR..RRR', 'R.R..R.R', 'RRR..RRR'],
    '🔑': ['........', '.ZYy....', 'Z..Yyyyy', 'Y..YYYYy', '.yyy.y.y', '........', '........', '........'],
    '📜': ['EEEEEEE.', '.lLLLLLE', '.LssssL.', '.LLLLLL.', '.LsssLL.', '.LLLLLL.', 'EEEEEEE.', '........'],
    '🚩': ['W.......', 'WRRRRR..', 'WRQRRRR.', 'WRRRRRr.', 'WRRrr...', 'W.......', 'W.......', 'W.......'],
    '📈': ['LLLLLLLL', 'LLLLLLGL', 'LLLLLGLL', 'LGLLGLLL', 'LLGGLLLL', 'LLLLLLLL', 'LLLLLLLL', 'llllllll'],
    '🔭': ['.......s', '.....XXs', '...XXSs.', '.XXSSs..', 'XSSss...', '.s.s....', '.s..s...', 's....s..'],
    '🚪': ['.WWWWWW.', '.WFFFFw.', '.WFwwFw.', '.WFFFFw.', '.WFFFYw.', '.WFwwFw.', '.WFFFFw.', '.wwwwww.'],
    '🏆': ['.ZYYYYy.', 'ZZYYYYyy', '.ZYYYYy.', '..ZYYy..', '...Yy...', '...Yy...', '..yyyy..', '.WWWWWW.'],
    '💧': ['...B....', '...BB...', '..CBBB..', '..CBBB..', '.CLBBBb.', '.CBBBBb.', '..BBBb..', '...bb...'],
    'ℹ': ['BBBBBBBB', 'BBBLBBBb', 'BBBBBBBb', 'BBLLBBBb', 'BBBLBBBb', 'BBBLBBBb', 'BBLLLBBb', 'bbbbbbbb'],
    '🎪': ['...YY...', '...RL...', '..RLRL..', '.RLRLRL.', 'RLRLRLRL', '.LRWWRL.', '.RLWWLR.', '.LRWWRL.']
  };

  // 따로 그린 큰 그림 (10×10, 외곽선을 직접 그림 / 외곽선 없는 반짝이 종류)
  const FULL = {
    '✨': ['..........', '...N...N..', '...Y..NYN.', '...Y...N..', 'NYYLYYN...', '...Y......', '...Y...N..', '...N..NYN.', '.......N..', '..........'],
    '❄': ['....b.....', '.b..B..b..', '..B.B.B...', '...BCB....', 'bBBCLCBBb.', '...BCB....', '..B.B.B...', '.b..B..b..', '....b.....', '..........'],
    '☀': ['....NN....', '.N.oooo.N.', '..oZZYYo..', '.oZYYYYyo.', 'NoZYYYYyoN', 'NoYYYYyyoN', '.oYYYyyyo.', '..oYyyyo..', '.N.oooo.N.', '....NN....'],
    '🌅': ['..........', '...oooo...', '..oZYYYo..', '.oZYYYYYo.', 'oYYYYYYYyo', 'oooooooooo', 'BBCCBBBCCB', 'bBBBCCBBBb', 'oooooooooo', '..........'],
    '💥': ['....R.....', '.R..N..R..', '..RNYNR...', '..NYZYN...', 'RNYZLZYNR.', '..NYZYN...', '..RNYNR...', '.R..N..R..', '....R.....', '..........'],
    '♨': ['..R..R..R.', '.R..R..R..', '..R..R..R.', '.R..R..R..', '..........', 'RR......RR', '.RRRRRRRR.', '..RRRRRR..', '..........', '..........'],
    '🎉': ['.Y..K...B.', '...R...Y..', '.B...oo...', '....oYNo.K', '..KoNYNYo.', '...oYNYNo.', '..oNYNYo..', '.oNYNoo...', 'oNYoo.....', 'ooo.......'],
    '🌈': ['..........', '..RRRRRR..', '.RNNNNNNR.', 'RNYYYYYYNR', 'RNYGGGGYNR', 'RNYG..GYNR', 'RNYG..GYNR', '..........', '..........', '..........']
  };

  // 같은 그림 돌려 쓰기
  const ALIAS = {
    '🌟': '⭐', '🏡': '🏠', '🏘': '🏠', '💸': '💰', '🛤': '🛣', '🌬': '💨', '🎊': '🎉',
    '📣': '📢', '🛠': '🔧', '🚶': '👤'
  };
  const ROT = { '👈': ['👆', 3], '👇': ['👆', 2] };

  // ---------- 그리기 ----------
  const gridCache = {};
  function grid(key) {
    if (gridCache[key]) return gridCache[key];
    if (ALIAS[key]) return (gridCache[key] = grid(ALIAS[key]));
    if (ROT[key]) {
      let g = grid(ROT[key][0]);
      for (let i = 0; i < ROT[key][1]; i++) g = g[0].map((_, x) => g.map((row) => row[x]).reverse()); // 시계 방향 90°
      return (gridCache[key] = g);
    }
    if (FULL[key]) return (gridCache[key] = FULL[key].map((r) => r.split('')));
    const src = ICONS[key];
    if (!src) return null;
    const g = Array.from({ length: 10 }, () => Array(10).fill('.'));
    src.forEach((row, y) => { for (let x = 0; x < 8; x++) g[y + 1][x + 1] = row[x] || '.'; });
    // 외곽선 자동: 칠한 칸과 위·아래·옆으로 붙은 빈칸
    const out = g.map((r) => r.slice());
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
      if (g[y][x] !== '.') continue;
      const n = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => { const v = g[y + dy] && g[y + dy][x + dx]; return v && v !== '.'; });
      if (n) out[y][x] = 'o';
    }
    return (gridCache[key] = out);
  }

  const canvasCache = {};
  function canvas(key, s = 1) {
    const ck = key + '@' + s;
    if (canvasCache[ck]) return canvasCache[ck];
    const g = grid(key);
    if (!g) return null;
    const c = document.createElement('canvas'); c.width = 10 * s; c.height = 10 * s;
    const ctx = c.getContext('2d');
    g.forEach((row, y) => row.forEach((ch, x) => { const col = PAL[ch]; if (col) { ctx.fillStyle = col; ctx.fillRect(x * s, y * s, s, s); } }));
    return (canvasCache[ck] = c);
  }
  const urlCache = {};
  function url(key, s = 2) {
    const ck = key + '@' + s;
    if (!urlCache[ck]) { const c = canvas(key, s); urlCache[ck] = c ? c.toDataURL('image/png') : ''; }
    return urlCache[ck];
  }

  // ---------- 이모지 찾기 ----------
  const KEYS = [...Object.keys(ICONS), ...Object.keys(FULL), ...Object.keys(ALIAS), ...Object.keys(ROT)]
    .sort((a, b) => b.length - a.length);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const RE_SRC = '(' + KEYS.map(esc).join('|') + ')\\uFE0F?';
  const RE_TEST = new RegExp(RE_SRC);
  const has = (t) => !!t && RE_TEST.test(t);
  function split(text) { // → ['글자', {k:'🐟'}, '글자', …]
    const re = new RegExp(RE_SRC, 'g'), out = [];
    let last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) out.push(text.slice(last, m.index));
      out.push({ k: m[1] });
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }

  // 글자 크기에 맞는 도트 배율 (12~17px 글자 → 2배 = 20px 아이콘)
  const scaleFor = (fs) => Math.max(2, Math.min(6, Math.round(fs / 8)));

  function makeImg(k, fs) {
    const s = scaleFor(fs), px = 10 * s;
    const img = document.createElement('img');
    img.className = 'pxi'; img.alt = k; img.draggable = false; img.src = url(k, s);
    const mv = Math.max(Math.floor((fs * 1.15 - px) / 2), -s); // 줄 높이가 크게 늘지 않게 (윗줄·아랫줄과 겹치지 않을 만큼만)
    img.style.cssText = `width:${px}px;height:${px}px;margin:${mv}px 1px;`;
    return img;
  }

  // ---------- 화면 글자 바꾸기 ----------
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'OPTION', 'SELECT', 'TITLE', 'INPUT', 'CANVAS']);
  function replaceTextNode(node) {
    const p = node.parentNode;
    if (!p || p.nodeType !== 1 || SKIP.has(p.tagName) || p.closest('.no-pxi')) return;
    const text = node.nodeValue;
    if (!has(text)) return;
    const fs = parseFloat(getComputedStyle(p).fontSize) || 14;
    const frag = document.createDocumentFragment();
    split(text).forEach((part) => frag.appendChild(typeof part === 'string' ? document.createTextNode(part) : makeImg(part.k, fs)));
    p.replaceChild(frag, node);
  }
  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) { replaceTextNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && SKIP.has(root.tagName)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (has(n.nodeValue) ? 1 : 3) });
    const list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(replaceTextNode);
  }

  let observer = null;
  function start() {
    if (observer || !document.body) return;
    scan(document.body);
    observer = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'characterData') replaceTextNode(m.target);
        else m.addedNodes.forEach(scan);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  // ---------- 캔버스 글자 ----------
  function fillText(ctx, text, x, y) {
    text = String(text);
    if (!has(text)) { ctx.fillText(text, x, y); return; }
    const fs = parseFloat((ctx.font.match(/(\d+(?:\.\d+)?)px/) || [0, 12])[1]);
    const s = Math.max(1, Math.round(fs / 9)), sz = 10 * s;
    const parts = split(text);
    const wOf = (p) => (typeof p === 'string' ? ctx.measureText(p).width : sz + 1);
    const total = parts.reduce((a, p) => a + wOf(p), 0);
    const al = ctx.textAlign;
    let cx = al === 'center' ? x - total / 2 : (al === 'right' || al === 'end') ? x - total : x;
    const bl = ctx.textBaseline;
    const top = bl === 'top' ? y - (sz - fs) / 2 : bl === 'middle' ? y - sz / 2 : bl === 'bottom' ? y - sz : y - fs * 0.85 - (sz - fs) / 2;
    ctx.save(); ctx.textAlign = 'left'; ctx.imageSmoothingEnabled = false;
    parts.forEach((p) => {
      if (typeof p === 'string') ctx.fillText(p, cx, y);
      else { const c = canvas(p.k, s); if (c) ctx.drawImage(c, Math.round(cx), Math.round(top)); }
      cx += wOf(p);
    });
    ctx.restore();
  }

  return { ICONS, FULL, ALIAS, keys: () => KEYS.slice(), has, split, canvas, url, fillText, scan, start, PAL };
})();
