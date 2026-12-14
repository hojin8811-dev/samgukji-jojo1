/* ═══════════════════════════════════════════════════════════════════════
   js/story_gongsun_maps.js — 열전 《🐎 공손강전》 전용 18×18 무대 30종 (v7.02)
   · 화마다 다른 전장을 data/story_gongsun.json 의 stage.map("__gongsun01" …)으로 고른다.
   · 본편 전장(SK.MAPS 의 siege·plain…)과 이름이 겹치지 않게 __gongsun 접두사를 쓴다.
   · 지형 문자는 본편과 같다: P 평지 · R 도로 · F 숲 · M 산지 · W 강물 · S 여울 ·
     B 다리 · G 성문 · C 성벽 · D 마당 · H 관아 · U 고지대 · J 갈대밭 ·
     Q 군량고 · Y 무기고 · N 목책 · L 부교 · O 포구 · V 마을 · A/E 본진 ·
     I 기름통 · X 함정 · Z 봉화대 · p 숨은 샛길
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SK = (window.SK = window.SK || {});
  SK.MAPS = SK.MAPS || {};
  SK.MAP_META = SK.MAP_META || {};

  /* ── __gongsun01 · m_snowplain ── */
  SK.MAPS['__gongsun01'] = [
    'PPPPPPPPPPNNNNNNNN',
    'PPPPPPPPWPNPPPQPPP',
    'PPPPPPPPWPNPPPPPPP',
    'PPPPPFPPWPPPPPPPPP',
    'PPPPFFPPWPPPPPpPPP',
    'PPPPPPPPWPPPUPPpPP',
    'PPPPPPPPWPJJIPPPpP',
    'PPPPPPPPWPJJJPPPpP',
    'PPPPPPPPSSPPPPPPpP',
    'PPRRRRRRSSXPPRPPpP',
    'PPPPPPPRWPPPPRPPpP',
    'PPPPPPPRWPPPPFPPpP',
    'PPPPFFPRWPPPPRPPpP',
    'PPPPFPPILLPPPRPPpP',
    'PPPPPPPRLLRRRRRpRP',
    'PRRRRRRRWPPPPPPPPP',
    'PPPPPPPPWPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun01'] = {"cols":18,"rows":18,"allyBase":{"x":2,"y":15},"enemyBase":{"x":15,"y":2},"villages":[{"type":"village","x":11,"y":11},{"type":"village","x":4,"y":7}]};

  /* ── __gongsun02 · m_iceriver ── */
  SK.MAPS['__gongsun02'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPNNNNNPPNNNPPPP',
    'PPPPPQPPPPPPPPZPPP',
    'PPPPPPPPPPPPPPUPPP',
    'PPPUPJJJPPPPJJJPPP',
    'PPPPPJIJPRPPJIJPPP',
    'PPPPpPPPRRRRRRRRRP',
    'PPPpPPPPPPPPPPPPPP',
    'WWWpSSWWBBWWSSWWWW',
    'WWWWSSWWBBWWSSWWWW',
    'PPPPPPPPRPPPPPPPPP',
    'PPpPPPPPRPPPPPPPPP',
    'PPPPFXPPRPPPPPFFPP',
    'PPpPPPPPRPPPPXFPPP',
    'PPPPPPPPRPPPPPPPPP',
    'PRRRRRRRRPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun02'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":15},"enemyBase":{"x":8,"y":2},"villages":[{"type":"village","x":4,"y":13},{"type":"village","x":12,"y":12}]};

  /* ── __gongsun03 · m_steppe ── */
  SK.MAPS['__gongsun03'] = [
    'PPPPPNPPPPPPNPPPPP',
    'PPPPPNNNPPNNNPPPPP',
    'PPPPPNQPPRPPNPPZPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPpUPPP',
    'PPPPUPPPPRPPPUPPPP',
    'PPPPPPPXPRPPPPpPPP',
    'PPPPPPPPPRPXPPPPPP',
    'PPPPIPPPPRPPPIpPPP',
    'PRRRRRRRRRRRRRRRRP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPFPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPFFPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun03'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":2},"villages":[{"type":"village","x":4,"y":14},{"type":"village","x":13,"y":12},{"type":"village","x":8,"y":6}]};

  /* ── __gongsun04 · m_citydef ── */
  SK.MAPS['__gongsun04'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPFPPPPPPPPPPPPPPP',
    'PFFPPPPPPPPPPPPFPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRRDDDDDDDP',
    'PDDDDDDDRRDDDDDDDP',
    'PDJJJDXDRRDDIDDDDP',
    'PDJJJDDDIRDDDDDDDP',
    'PDDDDDDDRRDDXDDDDP',
    'PDRRRRRRRRRRRRRRRP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDDDDHHRRHHDDDDDP',
    'PDDDDDHHRRHHDDDDDP',
    'PDQDDDDDRRDDDDDYDP',
    'PDDDVDDDRRDDDVDDDP',
    'PDDDDDDDDDDDDDDDDP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun04'] = {"cols":18,"rows":18,"allyBase":{"x":9,"y":15},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":4,"y":15},{"type":"village","x":13,"y":15}]};

  /* ── __gongsun05 · m_rivercross ── */
  SK.MAPS['__gongsun05'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPNNNNNPPNNNNNPPP',
    'PPPPPQPPPPPPPPZPPP',
    'PPPPPJJJPPPPJJJPPP',
    'PPPUUJJJPPPPJJJPPP',
    'PPPUPPPPRRRRRRRRRP',
    'PPPPPPIPPRPPIPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'WWWWLLWWSSWWLLWWWW',
    'WWWWLLWWSSWWLLWWWW',
    'WWWWLLWWSSWWLLWWWW',
    'PPPPPPPPRPPPPPPPPP',
    'PPPFXPPPRPPPPPXPPP',
    'PPFFPPPPRPPPPPFPPP',
    'PPPPPPPPRPPPPPPPPP',
    'PRRRRRRRRPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun05'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":15},"enemyBase":{"x":8,"y":2},"villages":[{"type":"village","x":4,"y":13},{"type":"village","x":13,"y":13},{"type":"village","x":8,"y":5}]};

  /* ── __gongsun06 · m_siege ── */
  SK.MAPS['__gongsun06'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDHHHRHHHHDDDDP',
    'PDJJJHHHRHHHHDDDpP',
    'PDJJJHHHRHHHIDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDXDDIDDDXDDDDP',
    'PDFRRRRRRRRRRRRFRP',
    'PDDDDDDDRDDDDDDDpP',
    'PDQDDDDDRDDDDDDYpP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun06'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":4,"y":14},{"type":"village","x":13,"y":14},{"type":"village","x":3,"y":11}]};

  /* ── __gongsun07 · m_plain ── */
  SK.MAPS['__gongsun07'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPNNNNPPNNNNZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPpUPPP',
    'PPPPUPPPPRPPPUUPPP',
    'PPPPPIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPFPPRPXPPPPPP',
    'PPPPPPPXPRPPPPpPPP',
    'PPPFPPPPPRPPPPPFFP',
    'PPPPPPPPPRPPPPpFPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun07'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":4,"y":12},{"type":"village","x":13,"y":12}]};

  /* ── __gongsun08 · m_granary ── */
  SK.MAPS['__gongsun08'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDDRDDDDDDpP',
    'PDDDDDDDDRDDDDDDDP',
    'PDDDQDDDDQDDDDYDpP',
    'PDDDDDDDDRDDDDDDDP',
    'PDDDDDXDIRDDIDDDpP',
    'PRRRRRRRRRRRRRRRRP',
    'PDDDDDDDDRDDDDDDpP',
    'PDDDDDDDDRDDXDDFDP',
    'PDFDDHHHHHHHHHFFpP',
    'PDDDDHHHHHHHHHDDDP',
    'PDDVDHHHHHHHHHVDpP',
    'PDJJJDDDDRDDDDDDDP',
    'PDDDDDDDDDDDDDDDDP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun08'] = {"cols":18,"rows":18,"allyBase":{"x":9,"y":16},"enemyBase":{"x":9,"y":2},"villages":[{"type":"village","x":3,"y":14},{"type":"village","x":14,"y":14},{"type":"village","x":8,"y":7}]};

  /* ── __gongsun09 · m_manor ── */
  SK.MAPS['__gongsun09'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'CDDDDDHHRRHHDDDDDC',
    'CDDDDDHHRRHHDDDDDC',
    'CDDDDDHHRRHHDDDDDC',
    'CDDDDDDDRRDDDXDDDC',
    'CRRRRXRRRRRRRRRYRC',
    'CDDDDDDDIRDFFIDDDC',
    'CDDDDFDDRRDFDDDDDC',
    'CDDDDDDDRRDDDDDDDC',
    'CCCCCCCCGGCCCCCCCC',
    'PPPPPPPPPPPPPPPPPP',
    'PPPVPPPPPPPPPPVPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun09'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":2},"villages":[{"type":"village","x":3,"y":15},{"type":"village","x":14,"y":15}]};

  /* ── __gongsun10 · m_pass ── */
  SK.MAPS['__gongsun10'] = [
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDZDMMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDpMMMMMM',
    'MMMMMMDQDDDDpMMMMM',
    'MMMMMMCCGGCCMMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDDMpMMMM',
    'MMMMMMXDDDDDMMMMMM',
    'MMMMMMPPRRPXMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPIRRIPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMVPRRPVMpMMMM',
    'MMMMMMPPPPPPpMMMMM',
    'MMMMMMPPPPPPMMMMMM'
  ];
  SK.MAP_META['__gongsun10'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":6,"y":15},{"type":"village","x":11,"y":15}]};

  /* ── __gongsun11 · m_pass ── */
  SK.MAPS['__gongsun11'] = [
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDZDMMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDpMMMMMM',
    'MMMMMMCQGGCCpMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDDMpMMMM',
    'MMMMMMXPRRPPMMMMMM',
    'MMMMMMPPRRPXMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPIRRIPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMVPRRPVMpMMMM',
    'MMMMMMPPPPPPpMMMMM',
    'MMMMMMPPPPPPMMMMMM'
  ];
  SK.MAP_META['__gongsun11'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":6,"y":15},{"type":"village","x":11,"y":15}]};

  /* ── __gongsun12 · m_siege ── */
  SK.MAPS['__gongsun12'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDHHHRHHHHDDDDP',
    'PDJJJHHHRHHHHDDDpP',
    'PDJJJHHHRHHHIDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDXDDIDDDXDDDDP',
    'PDFRRRRRRRRRRRRFFP',
    'PDDDDDDDRDDDDDDFpP',
    'PDQDDDDDRDDDDDDYpP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun12'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":4,"y":14},{"type":"village","x":13,"y":14},{"type":"village","x":3,"y":11}]};

  /* ── __gongsun13 · m_siege ── */
  SK.MAPS['__gongsun13'] = [
    'PPPPPPPPPPPPPPPPPP',
    'WWWWBBWWBBWWBBWWWW',
    'WWWWBBWWBBWWBBWWWW',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDHHHRHHHHDDDDP',
    'PDJJJHHHRHHHHDDDpP',
    'PDJJJHHHRHHHIDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDFDDXDDIDDDXDDDDP',
    'PFFRRRRRRRRRRRRFFP',
    'PDDDDDDDRDDDDDDFpP',
    'PDQDDDDDRDDDDDDYpP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun13'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":4,"y":14},{"type":"village","x":13,"y":14},{"type":"village","x":3,"y":11}]};

  /* ── __gongsun14 · m_plain ── */
  SK.MAPS['__gongsun14'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPUPPPPRPPPpPPPP',
    'PPPUUPPPPRPPPPUPPP',
    'PPPPPIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPFPPRPPPPpPPP',
    'PPPPPFFPPRPXPPPPPP',
    'PPPPPPPXPRPPPPpPPP',
    'PPPFFPPPPRPPPPPFPP',
    'PPPFPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun14'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":4,"y":12},{"type":"village","x":13,"y":12}]};

  /* ── __gongsun15 · m_plain ── */
  SK.MAPS['__gongsun15'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPNNNNPPNNNNZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPUPPPPRPPPPUPPP',
    'PPPPPIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPFPPRPPPPpPPP',
    'PPPPPFFPPRPXPPPPPP',
    'PPPPPPPXPRPPPPpPPP',
    'PPPFFPPPPRPPPPPFPP',
    'PPPFPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun15'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":4,"y":12},{"type":"village","x":13,"y":12}]};

  /* ── __gongsun16 · m_plain ── */
  SK.MAPS['__gongsun16'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPNNNNPPNNNNZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPpUPPP',
    'PPPPUPPPPRPPPUUPPP',
    'PPPPPIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPFPPRPXPPPPPP',
    'PPPPPPPXPRPPPPpPPP',
    'PPPFPPPPPRPPPPPFPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun16'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":4,"y":13},{"type":"village","x":13,"y":5}]};

  /* ── __gongsun17 · m_siege ── */
  SK.MAPS['__gongsun17'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDDDDDDDDDDP',
    'PDDDDDDDDDDDDDDDDP',
    'PDDDDDDDDDDDDDDDDP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDHHHRHHHHDDDDP',
    'PDJJJHHHRHHHHDDDpP',
    'PDJJJHHHRHHHIDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDXDDIDDDXDDFDP',
    'PDFRRRRRRRRRRRFFRP',
    'PDDDDDDDRDDDDDDDpP',
    'PDQDDDDDRDDDDDDYpP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun17'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":4,"y":14},{"type":"village","x":13,"y":14},{"type":"village","x":3,"y":11}]};

  /* ── __gongsun18 · m_siege ── */
  SK.MAPS['__gongsun18'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDHHHRHHHHDDDDP',
    'PDJJJHHHRHHHHDDDpP',
    'PDJJJHHHRHHHIDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDXDDIDDDXDDDDP',
    'PDFRRRRRRRRRRRRFRP',
    'PDDDDDDDRDDDDDDDpP',
    'PDQDDDDDRDDDDDDYpP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun18'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":4,"y":14},{"type":"village","x":13,"y":14},{"type":"village","x":3,"y":11}]};

  /* ── __gongsun19 · m_capital ── */
  SK.MAPS['__gongsun19'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDHHHHDDHHHHDDpP',
    'PDDDHHHHDDHHHHDDpP',
    'PDDDHHHHDDHHHHDDDP',
    'PDDDDDDDDDDDDDDDpP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRRDDDDDDpP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDDDDIDRRDIDDDDpP',
    'PDDDDDDDRRDDDDDDDP',
    'PRRRRXRRRRRRRXRRpP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDVDDDDRRDDDDVDpP',
    'PDQDDDDDRRDDDDDYDP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun19'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":3,"y":14},{"type":"village","x":14,"y":14},{"type":"village","x":8,"y":10}]};

  /* ── __gongsun20 · m_plain ── */
  SK.MAPS['__gongsun20'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPNNNNPPNNNNZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPUUPPPRPPPPUPPP',
    'PPPPUIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPFFPRPXPPPPPP',
    'PPPFPPFXPRPPPPpPPP',
    'PPFFPPPPPRPPPPPFPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun20'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":4,"y":12},{"type":"village","x":13,"y":12}]};

  /* ── __gongsun21 · m_coast ── */
  SK.MAPS['__gongsun21'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPQNNNPNNNNPZPPP',
    'PPPPPPPPHRPPPPPPPP',
    'PPPFPPPPPRPPPPUUPP',
    'PPPPPPPPPRPPPPUPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPIRPPIPPPPP',
    'PPPPXPPPPRPPPXPPPP',
    'PRRRRRRRRRRRRRRRRP',
    'PPPPPPPPPRPPPPPPPP',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW'
  ];
  SK.MAP_META['__gongsun21'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":10},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":2,"y":8},{"type":"village","x":15,"y":8}]};

  /* ── __gongsun22 · m_rivercross ── */
  SK.MAPS['__gongsun22'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPNNNNNPPNNNNNPPP',
    'PPPPPQPPPPPPPPZPPP',
    'PPPPPJJJPPPPJJJPPP',
    'PPPUPJJJPPPPJJJPPP',
    'PPPPPPPPRRRRRRRRRP',
    'PPPPPPIPPRPPIPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'WWWWLLWWSSWWLLWWWW',
    'WWWWLLWWSSWWLLWWWW',
    'WWWWLLWWSSWWLLWWWW',
    'PPPPPPPPRPPPPPPPPP',
    'PPPPXPPPRPPPPPXPPP',
    'PPPFPPPPRPPPPPFFPP',
    'PPPPPPPPRPPPPPFPPP',
    'PRRRRRRRRPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun22'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":15},"enemyBase":{"x":8,"y":2},"villages":[{"type":"village","x":4,"y":13},{"type":"village","x":13,"y":13},{"type":"village","x":8,"y":5}]};

  /* ── __gongsun23 · m_plain ── */
  SK.MAPS['__gongsun23'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPUPPPPRPPPpPPPP',
    'PPPUUPPPPRPPPPUPPP',
    'PPPPPIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPFPPRPXPPPPPP',
    'PPPPPPPXPRPPPPpPPP',
    'PPPFPPPPPRPPPPPFPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun23'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":4,"y":12},{"type":"village","x":13,"y":12}]};

  /* ── __gongsun24 · m_cityfire ── */
  SK.MAPS['__gongsun24'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPIPIPPPP',
    'CCCPPCCCGGCCCPPCCC',
    'PDDDDDDDDRDDDDDDDP',
    'PDDDDDDDDRDDIDDDDP',
    'PDDDDDDDDRDDDDDFDP',
    'PDQDDDDDDRDDDDFFDP',
    'PDDDDDDDDRDDDDDDDP',
    'PRRRRRRRRRRRRRRRRP',
    'PDDDDDDDDRDDDDDDDP',
    'PDDDDDHHHRHHDDDDDP',
    'PDDDDDHHHRHHDDDDDP',
    'PDDDDDHHHRHHDDDDDP',
    'PDDVDDDDDRDDDDVDDP',
    'PDDDDDDDDDDDDDDDDP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun24'] = {"cols":18,"rows":18,"allyBase":{"x":9,"y":15},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":3,"y":15},{"type":"village","x":14,"y":15}]};

  /* ── __gongsun25 · m_granary ── */
  SK.MAPS['__gongsun25'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDDRDDDDDDpP',
    'PDDDDDDDDRDDDDDDDP',
    'PDDDQDDDDQDDDDYDpP',
    'PDDDDDDDDRDDDDDDDP',
    'PDDDDDXDIRDDIDDDpP',
    'PRRRRRRRRRRRRRRRRP',
    'PDDDDDDDDRDDDDDDpP',
    'PDDDDDDDDRDDXDDFDP',
    'PDFDDHHHHHHHHHFFpP',
    'PDDDDHHHHHHHHHDDDP',
    'PDDVDHHHHHHHHHVDpP',
    'PDJJJDDDDRDDDDDDDP',
    'PDDDDDDDDDDDDDDDDP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun25'] = {"cols":18,"rows":18,"allyBase":{"x":9,"y":16},"enemyBase":{"x":9,"y":2},"villages":[{"type":"village","x":3,"y":14},{"type":"village","x":14,"y":14},{"type":"village","x":8,"y":7}]};

  /* ── __gongsun26 · m_capital ── */
  SK.MAPS['__gongsun26'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDHHHHDDHHHHDDpP',
    'PDDDHHHHDDHHHHDDpP',
    'PDDDHHHHDDHHHHDDDP',
    'PDDDDDDDDDDDDDDDpP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRRDDDDDDpP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDDDDIDRRDIDDDDpP',
    'PDDDDDDDRRDDDDDDDP',
    'PRRRRXRRRRRRRXRRpP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDVDDDDRRDDDDVDpP',
    'PDQDDDDDRRDDDDDYDP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun26'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":3,"y":14},{"type":"village","x":14,"y":14},{"type":"village","x":8,"y":10}]};

  /* ── __gongsun27 · m_pass ── */
  SK.MAPS['__gongsun27'] = [
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDZDMMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDpMMMMMM',
    'MMMMMMCQGGCCpMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDDMpMMMM',
    'MMMMMMXPRRPPMMMMMM',
    'MMMMMMPPRRPXMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPIRRIPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMVPRRPVMpMMMM',
    'MMMMMMPPPPPPpMMMMM',
    'MMMMMMPPPPPPMMMMMM'
  ];
  SK.MAP_META['__gongsun27'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":6,"y":15},{"type":"village","x":11,"y":15}]};

  /* ── __gongsun28 · m_citydef ── */
  SK.MAPS['__gongsun28'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPFFPPPPPPPPPPPFPP',
    'PPFPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRRDDDDDDDP',
    'PDDDDDDDRRDDDDDDDP',
    'PDJJJDXDRRDDIDDDDP',
    'PDJJJDDDIRDDDDDDDP',
    'PDDDDDDDRRDDXDDDDP',
    'PDRRRRRRRRRRRRRRRP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDDDDHHRRHHDDDDDP',
    'PDDDDDHHRRHHDDDDDP',
    'PDQDDDDDRRDDDDDYDP',
    'PDDDVDDDRRDDDVDDDP',
    'PDDDDDDDDDDDDDDDDP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun28'] = {"cols":18,"rows":18,"allyBase":{"x":9,"y":15},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":4,"y":15},{"type":"village","x":13,"y":15}]};

  /* ── __gongsun29 · m_plain ── */
  SK.MAPS['__gongsun29'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPNNNNPPNNNNZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPUUPPPRPPPPUPPP',
    'PPPPUIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPFFPRPXPPPPPP',
    'PPPFPPFXPRPPPPpPPP',
    'PPFFPPPPPRPPPPPFPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun29'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":5,"y":12},{"type":"village","x":13,"y":12}]};

  /* ── __gongsun30 · m_plain ── */
  SK.MAPS['__gongsun30'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPNNNNPPNNNNZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPUPPPPRPPPPUPPP',
    'PPPPPIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPFFPRPXPPPPPP',
    'PPPPPPFXPRPPPPpPPP',
    'PPPFPPPPPRPPPPPFPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun30'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":4,"y":12},{"type":"village","x":13,"y":12}]};

  /* ── __gongsun31 · m_plain ── */
  SK.MAPS['__gongsun31'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPUPPPPRPPPPUUPP',
    'PPPPPIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPFPPRPXPPPPPP',
    'PPPPPPPXPRPPPPpFPP',
    'PPPFPPPPPRPPPPFFPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun31'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":4,"y":12},{"type":"village","x":13,"y":12}]};

  /* ── __gongsun32 · m_plain ── */
  SK.MAPS['__gongsun32'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPNNNNPPNNNNZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPUPPPPRPPPpPPPP',
    'PPPUUPPPPRPPPPUUPP',
    'PPPPPIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPFPPRPXPPPPPP',
    'PPPPPPPXPRPPPPpFPP',
    'PPPFPPPPPRPPPPFFPP',
    'PPPPPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun32'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":4,"y":12},{"type":"village","x":13,"y":11}]};

  /* ── __gongsun33 · m_plain ── */
  SK.MAPS['__gongsun33'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPNNNNPPNNNNZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPUPPPPRPPPpPPPP',
    'PPPUUPPPPRPPPPUPPP',
    'PPPPPIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPFPPRPPPPpPPP',
    'PPPPPFFPPRPXPPPPPP',
    'PPPPPPPXPRPPPPpPPP',
    'PPPFFPPPPRPPPPPFPP',
    'PPPFPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun33'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":4,"y":12},{"type":"village","x":13,"y":12}]};

  /* ── __gongsun34 · m_plain ── */
  SK.MAPS['__gongsun34'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPNNNNPPNNNNZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPUPPPPRPPPPUPPP',
    'PPPPPIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPFPPRPPPPpPPP',
    'PPPPPFFPPRPXPPPPPP',
    'PPPPPPPXPRPPPPpPPP',
    'PPPFFPPPPRPPPPPFPP',
    'PPPFPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun34'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":4,"y":13},{"type":"village","x":13,"y":5}]};

  /* ── __gongsun35 · m_siege ── */
  SK.MAPS['__gongsun35'] = [
    'PPPPPPPPPPPPPPPPPP',
    'WWWWBBWWBBWWBBWWWW',
    'WWWWBBWWBBWWBBWWWW',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDHHHRHHHHDDDDP',
    'PDJJJHHHRHHHHDDDpP',
    'PDJJJHHHRHHHIDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDXDDIDDDXDDFDP',
    'PDFRRRRRRRRRRRFFRP',
    'PDDDDDDDRDDDDDDDpP',
    'PDQDDDDDRDDDDDDYpP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun35'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":4,"y":14},{"type":"village","x":13,"y":14},{"type":"village","x":3,"y":11}]};

  /* ── __gongsun36 · m_rivercross ── */
  SK.MAPS['__gongsun36'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPNNNNNPPNNNNNPPP',
    'PPPPPQPPPPPPPPZPPP',
    'PPPPPJJJPPPPJJJPPP',
    'PPPUPJJJPPPPJJJPPP',
    'PPPPPPPPRRRRRRRRRP',
    'PPPPPPIPPRPPIPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'WWWWLLWWSSWWLLWWWW',
    'WWWWLLWWSSWWLLWWWW',
    'WWWWLLWWSSWWLLWWWW',
    'PPPPPPPPRPPPPPPPPP',
    'PPPPXPPPRPPPPPXPPP',
    'PPPFPPPPRPPPPFFPPP',
    'PPPPPPPPRPPPPPPPPP',
    'PRRRRRRRRPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun36'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":15},"enemyBase":{"x":8,"y":2},"villages":[{"type":"village","x":4,"y":13},{"type":"village","x":13,"y":13},{"type":"village","x":8,"y":5}]};

  /* ── __gongsun37 · m_coast ── */
  SK.MAPS['__gongsun37'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPQNNNPNNNNPZPPP',
    'PPPPPPPPHRPPPPPPPP',
    'PPPFFPPPPRPPPPUPPP',
    'PPPFPPPPPRPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPIRPPIPPPPP',
    'PPPPXPPPPRPPPXPPPP',
    'PRRRRRRRRRRRRRRRRP',
    'PPPPPPPPPRPPPPPPPP',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW'
  ];
  SK.MAP_META['__gongsun37'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":10},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":2,"y":8},{"type":"village","x":15,"y":8}]};

  /* ── __gongsun38 · m_coast ── */
  SK.MAPS['__gongsun38'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPHHHHQHHHHIHHHHPP',
    'PPHHHHHHHHHHHHHHPP',
    'PPPPPPPPDDPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PPPPPPPPLLPPPPPPPP',
    'WWWWWWWWLLWWWWWWWW',
    'WWWWWWWWLLWWWWWWWW',
    'WWWWWWWWLLWWWWWWWW',
    'WWWWWOWWLLWWOWWWWW',
    'WWWWWLWWLLWWLWWWWW',
    'WWWWWWWWLLWWWWWWWW',
    'PPPPPPPPPPPPPPPPPP',
    'PPPVPPPPPPPPPPVPPP',
    'PPFFFPPPPPPPPFFFPP',
    'PPPFPPPPPPPPPPFPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun38'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":7,"y":0},"villages":[{"type":"village","x":3,"y":13},{"type":"village","x":14,"y":13}]};

  /* ── __gongsun39 · m_manor ── */
  SK.MAPS['__gongsun39'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'CDDDDDHHRRHHDDDDDC',
    'CDDDDDHHRRHHDDDDDC',
    'CDDDDDHHRRHHDDDDDC',
    'CDDDDDDDRRDDDXDDDC',
    'CRRRRXRRRRRRRRRYRC',
    'CDDDDDDDIRDFDIDDDC',
    'CDDDDFDDRRDDDDDDDC',
    'CDDDDDDDRRDDDDDDDC',
    'CCCCCCCCGGCCCCCCCC',
    'PPPPPPPPPPPPPPPPPP',
    'PPPVPPPPPPPPPPVPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun39'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":2},"villages":[{"type":"village","x":3,"y":15},{"type":"village","x":14,"y":15}]};

  /* ── __gongsun40 · m_coast ── */
  SK.MAPS['__gongsun40'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPQNNNPNNNNPZPPP',
    'PPPPPPPPHRPPPPPPPP',
    'PPPFPPPPPRPPPPUUPP',
    'PPPPPPPPPRPPPPUPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPIRPPIPPPPP',
    'PPPPXPPPPRPPPXPPPP',
    'PRRRRRRRRRRRRRRRRP',
    'PPPPPPPPPRPPPPPPPP',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW',
    'WWWWWOOLWWWOOWWWWW'
  ];
  SK.MAP_META['__gongsun40'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":10},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":2,"y":8},{"type":"village","x":15,"y":8}]};

  /* ── __gongsun41 · m_siege ── */
  SK.MAPS['__gongsun41'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDDDDDDDDDDP',
    'PDDDDDDDDDDDDDDDDP',
    'PDDDDDDDDDDDDDDDDP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDHHHRHHHHDDDDP',
    'PDJJJHHHRHHHHDDDpP',
    'PDJJJHHHRHHHIDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDXDDIDDDXDDDDP',
    'PDFRRRRRRRRRRRRFFP',
    'PDDDDDDDRDDDDDDFpP',
    'PDQDDDDDRDDDDDDYpP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun41'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":4,"y":14},{"type":"village","x":13,"y":14},{"type":"village","x":3,"y":11}]};

  /* ── __gongsun42 · m_coast ── */
  SK.MAPS['__gongsun42'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPHHHHQHHHHIHHHHPP',
    'PPHHHHHHHHHHHHHHPP',
    'PPPPPPPPDDPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PPPPPPPPLLPPPPPPPP',
    'WWWWWWWWLLWWWWWWWW',
    'WWWWWWWWLLWWWWWWWW',
    'WWWWWWWWLLWWWWWWWW',
    'WWWWWOWWLLWWOWWWWW',
    'WWWWWLWWLLWWLWWWWW',
    'WWWWWWWWLLWWWWWWWW',
    'PPPPPPPPPPPPPPPPPP',
    'PPPVPPPPPPPPPPVPPP',
    'PPFFFPPPPPPPPFFFPP',
    'PPPFPPPPPPPPPPFPPP',
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun42'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":7,"y":0},"villages":[{"type":"village","x":3,"y":13},{"type":"village","x":14,"y":13}]};

  /* ── __gongsun43 · m_plain ── */
  SK.MAPS['__gongsun43'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPNNNNPPNNNNZPPP',
    'PPPPQPPPPRPPPPPPPP',
    'PPPPUPPPPRPPPpPPPP',
    'PPPUUPPPPRPPPPUPPP',
    'PPPPPIPPPRPPPPpPPP',
    'PPPPPPPPPRPPPIPPPP',
    'PRRRRRRRRRRRRRpRRP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPFPPRPPPPpPPP',
    'PPPPPFFPPRPXPPPPPP',
    'PPPPPPPXPRPPPPpPPP',
    'PPPFFPPPPRPPPPPFPP',
    'PPPFPPPPPRPPPPpPPP',
    'PPPPPPPPPRPPPpPPPP',
    'PPPPPPPPPRPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun43'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":5,"y":13},{"type":"village","x":13,"y":5}]};

  /* ── __gongsun44 · m_pass ── */
  SK.MAPS['__gongsun44'] = [
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDZDMMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDpMMMMMM',
    'MMMMMMDQDDDDpMMMMM',
    'MMMMMMCCGGCCMMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDDMpMMMM',
    'MMMMMMXDDDDDMMMMMM',
    'MMMMMMPPRRPXMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPIRRIPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMVPRRPVMpMMMM',
    'MMMMMMPPPPPPpMMMMM',
    'MMMMMMPPPPPPMMMMMM'
  ];
  SK.MAP_META['__gongsun44'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":6,"y":15},{"type":"village","x":11,"y":15}]};

  /* ── __gongsun45 · m_pass ── */
  SK.MAPS['__gongsun45'] = [
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDZDMMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDpMMMMMM',
    'MMMMMMCQGGCCpMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDDMpMMMM',
    'MMMMMMXPRRPPMMMMMM',
    'MMMMMMPPRRPXMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPIRRIPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMVPRRPVMpMMMM',
    'MMMMMMPPPPPPpMMMMM',
    'MMMMMMPPPPPPMMMMMM'
  ];
  SK.MAP_META['__gongsun45'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":6,"y":15},{"type":"village","x":11,"y":15}]};

  /* ── __gongsun46 · m_pass ── */
  SK.MAPS['__gongsun46'] = [
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDZDMMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMDDDDDpMMMMMM',
    'MMMMMMDQDDDDpMMMMM',
    'MMMMMMDDDDDDMMMMMM',
    'MMMMMMCCGGCCMMMMMM',
    'MMMMMMDDDDDDMpMMMM',
    'MMMMMMXDDDDDMMMMMM',
    'MMMMMMDDDDDXMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPIRRIPMMMMMM',
    'MMMMMMPPRRPPMpMMMM',
    'MMMMMMPPRRPPMMMMMM',
    'MMMMMMVPRRPVMpMMMM',
    'MMMMMMPPPPPPpMMMMM',
    'MMMMMMPPPPPPMMMMMM'
  ];
  SK.MAP_META['__gongsun46'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":8,"y":1},"villages":[{"type":"village","x":6,"y":15},{"type":"village","x":11,"y":15}]};

  /* ── __gongsun47 · m_siege ── */
  SK.MAPS['__gongsun47'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDDDDDDDDDDP',
    'PDDDDDDDDDDDDDDDDP',
    'PDDDDDDDDDDDDDDDDP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDHHHRHHHHDDDDP',
    'PDJJJHHHRHHHHDDDpP',
    'PDJJJHHHRHHHIDDDDP',
    'PDDDDDDDRDDDDDDDpP',
    'PDDDDXDDIDDDXDDDDP',
    'PDFFRRRRRRRRRRRFRP',
    'PDFDDDDDRDDDDDDDpP',
    'PDQDDDDDRDDDDDDYpP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun47'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":4,"y":14},{"type":"village","x":13,"y":14},{"type":"village","x":3,"y":11}]};

  /* ── __gongsun48 · m_capital ── */
  SK.MAPS['__gongsun48'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDHHHHDDHHHHDDpP',
    'PDDDHHHHDDHHHHDDpP',
    'PDDDHHHHDDHHHHDDDP',
    'PDDDDDDDDDDDDDDDpP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRRDDDDDDpP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDDDDIDRRDIDDDDpP',
    'PDDDDDDDRRDDDDDDDP',
    'PRRRRXRRRRRRRXRRpP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDVDDDDRRDDDDVDpP',
    'PDQDDDDDRRDDDDDYDP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun48'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":3,"y":14},{"type":"village","x":14,"y":14},{"type":"village","x":8,"y":10}]};

  /* ── __gongsun49 · m_capital ── */
  SK.MAPS['__gongsun49'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDHHHHDDHHHHDDpP',
    'PDDDHHHHDDHHHHDDpP',
    'PDDDHHHHDDHHHHDDDP',
    'PDDDDDDDDDDDDDDDpP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRRDDDDDDpP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDDDDIDRRDIDDDDpP',
    'PDDDDDDDRRDDDDDDDP',
    'PRRRRXRRRRRRRXRRpP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDVDDDDRRDDDDVDpP',
    'PDQDDDDDRRDDDDDYDP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun49'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":3,"y":14},{"type":"village","x":14,"y":14},{"type":"village","x":8,"y":10}]};

  /* ── __gongsun50 · m_capital ── */
  SK.MAPS['__gongsun50'] = [
    'PPPPPPPPPPPPPPPPPP',
    'PPPPPPPPPPPPPPPPPP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDHHHHDDHHHHDDpP',
    'PDDDHHHHDDHHHHDDpP',
    'PDDDHHHHDDHHHHDDDP',
    'PDDDDDDDDDDDDDDDpP',
    'CCCCCCCCGGCCCCCCCC',
    'PDDDDDDDRRDDDDDDpP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDDDDIDRRDIDDDDpP',
    'PDDDDDDDRRDDDDDDDP',
    'PRRRRXRRRRRRRXRRpP',
    'PDDDDDDDRRDDDDDDDP',
    'PDDVDDDDRRDDDDVDpP',
    'PDQDDDDDRRDDDDDYDP',
    'PDDDDDDDDDDDDDDDpP',
    'PPPPPPPPPPPPPPPPPP'
  ];
  SK.MAP_META['__gongsun50'] = {"cols":18,"rows":18,"allyBase":{"x":8,"y":16},"enemyBase":{"x":9,"y":1},"villages":[{"type":"village","x":3,"y":14},{"type":"village","x":14,"y":14},{"type":"village","x":8,"y":10}]};

})();
