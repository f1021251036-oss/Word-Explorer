/**
 * Calibrated Waypoints, Traced Golden Road Path, and Focus Points
 * for Golden Road Across Tropical Islands (1672 x 941).
 *
 * Generated automatically from arc-length path sampling.
 */

export const NATIVE_MAP_WIDTH = 1672;
export const NATIVE_MAP_HEIGHT = 941;
export const MAP_ASPECT_RATIO = NATIVE_MAP_WIDTH / NATIVE_MAP_HEIGHT; // ~1.7768

/**
 * Job 3: DEFAULT_ZOOM depending on viewport width:
 * < 400px: 1.5
 * 400 - 767px: 1.35
 * 768 - 1199px: 1.2
 * >= 1200px: 1.0
 */
export const DEFAULT_ZOOM_BY_VIEWPORT = {
  narrowMobile: 1.5,
  standardMobile: 1.35,
  tablet: 1.2,
  desktop: 1.0,
} as const;

export function getDefaultZoomForWidth(width: number): number {
  if (width < 400) return DEFAULT_ZOOM_BY_VIEWPORT.narrowMobile;
  if (width < 768) return DEFAULT_ZOOM_BY_VIEWPORT.standardMobile;
  if (width < 1200) return DEFAULT_ZOOM_BY_VIEWPORT.tablet;
  return DEFAULT_ZOOM_BY_VIEWPORT.desktop;
}

export interface IslandFocusPoint {
  stageNumber: number;
  name: string;
  xPct: number;
  yPct: number;
  pixelX: number;
  pixelY: number;
}

/**
 * Focus point per island (Job 1.11, Job 3.4)
 */
export const ISLAND_FOCUS_POINTS: Record<number, IslandFocusPoint> = {
  1: {
    stageNumber: 1,
    name: 'Forest',
    xPct: 26.0,
    yPct: 72.0,
    pixelX: Math.round((26.0 / 100) * NATIVE_MAP_WIDTH),
    pixelY: Math.round((72.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  2: {
    stageNumber: 2,
    name: 'Island',
    xPct: 36.0,
    yPct: 49.0,
    pixelX: Math.round((36.0 / 100) * NATIVE_MAP_WIDTH),
    pixelY: Math.round((49.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  3: {
    stageNumber: 3,
    name: 'Rome',
    xPct: 66.0,
    yPct: 46.0,
    pixelX: Math.round((66.0 / 100) * NATIVE_MAP_WIDTH),
    pixelY: Math.round((46.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  4: {
    stageNumber: 4,
    name: 'Mountain',
    xPct: 72.0,
    yPct: 18.0,
    pixelX: Math.round((72.0 / 100) * NATIVE_MAP_WIDTH),
    pixelY: Math.round((18.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  5: {
    stageNumber: 5,
    name: 'Cave',
    xPct: 36.0,
    yPct: 20.0,
    pixelX: Math.round((36.0 / 100) * NATIVE_MAP_WIDTH),
    pixelY: Math.round((20.0 / 100) * NATIVE_MAP_HEIGHT),
  },
};

export interface RegionBannerPosition {
  stageNumber: number;
  bannerXPct: number;
  bannerYPct: number;
  bannerPixelX: number;
  bannerPixelY: number;
}

/**
 * Place label pill positions on empty water/land clear of road, nodes & landmarks
 */
export const REGION_BANNER_POSITIONS: Record<number, RegionBannerPosition> = {
  1: {
    stageNumber: 1,
    bannerXPct: 14.5,
    bannerYPct: 79.5,
    bannerPixelX: Math.round((14.5 / 100) * NATIVE_MAP_WIDTH),
    bannerPixelY: Math.round((79.5 / 100) * NATIVE_MAP_HEIGHT),
  },
  2: {
    stageNumber: 2,
    bannerXPct: 21.0,
    bannerYPct: 44.0,
    bannerPixelX: Math.round((21.0 / 100) * NATIVE_MAP_WIDTH),
    bannerPixelY: Math.round((44.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  3: {
    stageNumber: 3,
    bannerXPct: 54.0,
    bannerYPct: 61.0,
    bannerPixelX: Math.round((54.0 / 100) * NATIVE_MAP_WIDTH),
    bannerPixelY: Math.round((61.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  4: {
    stageNumber: 4,
    bannerXPct: 82.0,
    bannerYPct: 12.0,
    bannerPixelX: Math.round((82.0 / 100) * NATIVE_MAP_WIDTH),
    bannerPixelY: Math.round((12.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  5: {
    stageNumber: 5,
    bannerXPct: 22.0,
    bannerYPct: 15.0,
    bannerPixelX: Math.round((22.0 / 100) * NATIVE_MAP_WIDTH),
    bannerPixelY: Math.round((15.0 / 100) * NATIVE_MAP_HEIGHT),
  },
};

/**
 * Traced SVG continuous golden road paths for locked/unlocked trail overlay & dev debug
 */
export const TRACED_ROAD_PATHS: string[] = [
  // Section 1
  'M 785.0 814.0 L 782.9 813.3 L 780.5 812.4 L 777.8 811.4 L 774.8 810.3 L 771.5 809.1 L 768.0 807.9 L 764.3 806.5 L 760.4 805.1 L 756.4 803.6 L 752.2 802.1 L 747.9 800.6 L 743.6 799.1 L 739.2 797.5 L 734.9 796.0 L 730.5 794.5 L 726.2 793.1 L 722.0 791.7 L 717.8 790.4 L 713.8 789.2 L 710.0 788.0 L 706.2 786.9 L 702.5 785.8 L 698.7 784.8 L 694.9 783.8 L 691.1 782.8 L 687.3 781.8 L 683.5 780.8 L 679.7 779.8 L 675.9 778.9 L 672.1 778.0 L 668.3 777.1 L 664.6 776.2 L 660.8 775.4 L 657.1 774.6 L 653.3 773.8 L 649.6 773.0 L 645.9 772.2 L 642.3 771.4 L 638.6 770.7 L 635.0 770.0 L 631.4 769.3 L 628.0 768.8 L 624.5 768.2 L 621.2 767.8 L 617.8 767.3 L 614.5 766.9 L 611.2 766.6 L 608.0 766.2 L 604.7 765.9 L 601.4 765.6 L 598.1 765.2 L 594.8 764.8 L 591.5 764.4 L 588.1 764.0 L 584.6 763.5 L 581.0 763.0 L 577.4 762.3 L 573.7 761.7 L 569.9 760.9 L 566.0 760.0 L 562.0 759.0 L 557.8 757.9 L 553.5 756.6 L 549.1 755.3 L 544.6 753.9 L 540.1 752.4 L 535.5 750.9 L 530.8 749.3 L 526.1 747.7 L 521.4 746.1 L 516.7 744.5 L 512.0 742.9 L 507.3 741.4 L 502.6 739.9 L 498.0 738.5 L 493.4 737.1 L 488.9 735.9 L 484.5 734.8 L 480.2 733.8 L 476.0 733.0 L 471.9 732.3 L 467.8 731.8 L 463.8 731.5 L 459.9 731.2 L 456.0 731.1 L 452.1 731.0 L 448.3 731.1 L 444.5 731.1 L 440.8 731.2 L 437.1 731.4 L 433.4 731.5 L 429.7 731.6 L 426.0 731.7 L 422.3 731.8 L 418.6 731.7 L 414.9 731.6 L 411.2 731.4 L 407.5 731.1 L 403.8 730.6 L 400.0 730.0 L 396.2 729.2 L 392.5 728.3 L 388.7 727.3 L 384.9 726.2 L 381.2 724.9 L 377.4 723.6 L 373.7 722.2 L 369.9 720.8 L 366.2 719.4 L 362.4 717.9 L 358.7 716.4 L 355.0 714.9 L 351.2 713.4 L 347.5 712.0 L 343.7 710.6 L 340.0 709.3 L 336.2 708.1 L 332.5 707.0 L 328.7 705.9 L 325.0 705.0 L 321.2 704.2 L 317.3 703.6 L 313.3 703.1 L 309.2 702.8 L 305.1 702.5 L 301.0 702.3 L 296.8 702.1 L 292.6 702.0 L 288.5 701.9 L 284.4 701.8 L 280.4 701.7 L 276.5 701.5 L 272.6 701.2 L 268.9 700.9 L 265.3 700.5 L 261.9 699.9 L 258.6 699.2 L 255.5 698.3 L 252.6 697.3 L 250.0 696.0 L 247.6 694.6 L 245.4 693.1 L 243.4 691.4 L 241.5 689.7 L 239.9 687.9 L 238.3 686.0 L 237.0 684.0 L 235.7 681.9 L 234.5 679.7 L 233.4 677.4 L 232.4 675.1 L 231.5 672.6 L 230.6 670.1 L 229.7 667.5 L 228.8 664.8 L 227.9 662.0 L 227.0 659.1 L 226.1 656.1 L 225.1 653.1 L 224.0 650.0 L 222.9 646.7 L 221.7 643.1 L 220.5 639.3 L 219.3 635.3 L 218.1 631.1 L 216.9 626.7 L 215.8 622.3 L 214.6 617.8 L 213.5 613.2 L 212.4 608.6 L 211.3 604.1 L 210.4 599.6 L 209.5 595.2 L 208.6 591.0 L 207.9 586.9 L 207.3 583.0 L 206.8 579.3 L 206.4 575.9 L 206.1 572.8 L 206.0 570.0 L 206.0 567.5 L 206.0 565.2 L 206.1 563.2 L 206.2 561.3 L 206.4 559.6 L 206.7 558.1 L 207.0 556.7 L 207.5 555.4 L 208.0 554.3 L 208.6 553.2 L 209.4 552.3 L 210.2 551.5 L 211.2 550.7 L 212.3 550.0 L 213.5 549.3 L 214.9 548.6 L 216.5 548.0 L 218.1 547.3 L 220.0 546.7 L 222.0 546.0 L 224.2 545.3 L 226.6 544.7 L 229.2 544.2 L 232.0 543.6 L 234.9 543.2 L 238.0 542.8 L 241.3 542.4 L 244.6 542.1 L 248.1 541.9 L 251.7 541.7 L 255.3 541.5 L 259.1 541.4 L 262.9 541.3 L 266.7 541.3 L 270.6 541.3 L 274.5 541.4 L 278.4 541.5 L 282.3 541.6 L 286.2 541.8 L 290.0 542.0 L 293.9 542.3 L 297.9 542.7 L 302.0 543.3 L 306.2 544.0 L 310.5 544.7 L 314.9 545.5 L 319.3 546.4 L 323.7 547.3 L 328.2 548.3 L 332.7 549.2 L 337.2 550.1 L 341.6 551.0 L 346.1 551.8 L 350.4 552.6 L 354.8 553.3 L 359.0 553.9 L 363.2 554.4 L 367.2 554.8 L 371.2 555.0 L 375.0 555.0 L 378.8 554.9 L 382.6 554.6 L 386.5 554.1 L 390.3 553.6 L 394.2 552.9 L 398.0 552.1 L 401.8 551.2 L 405.6 550.3 L 409.2 549.3 L 412.8 548.3 L 416.3 547.3 L 419.6 546.3 L 422.9 545.3 L 425.9 544.3 L 428.8 543.4 L 431.5 542.5 L 434.0 541.7 L 436.2 541.0 L 438.2 540.4 L 440.0 540.0 L 440.0 540.0',
  // Section 2
  'M 465.0 530.0 L 466.4 529.5 L 468.0 528.8 L 469.8 528.1 L 471.8 527.4 L 474.0 526.5 L 476.3 525.6 L 478.8 524.7 L 481.4 523.7 L 484.1 522.6 L 486.9 521.6 L 489.7 520.5 L 492.6 519.3 L 495.5 518.2 L 498.4 517.0 L 501.3 515.8 L 504.2 514.6 L 507.0 513.5 L 509.8 512.3 L 512.4 511.1 L 515.0 510.0 L 517.5 508.8 L 520.0 507.6 L 522.5 506.4 L 525.0 505.1 L 527.5 503.8 L 530.0 502.4 L 532.5 501.0 L 535.0 499.6 L 537.5 498.3 L 540.0 496.9 L 542.5 495.5 L 545.0 494.2 L 547.5 492.8 L 550.0 491.6 L 552.5 490.3 L 555.0 489.1 L 557.5 488.0 L 560.0 486.9 L 562.5 485.9 L 565.0 485.0 L 567.5 484.1 L 570.0 483.3 L 572.5 482.6 L 574.9 481.9 L 577.4 481.2 L 579.8 480.6 L 582.3 480.0 L 584.8 479.4 L 587.2 478.9 L 589.7 478.4 L 592.2 478.0 L 594.6 477.6 L 597.1 477.2 L 599.6 476.8 L 602.1 476.4 L 604.7 476.1 L 607.2 475.8 L 609.8 475.5 L 612.4 475.3 L 615.0 475.0 L 617.6 474.8 L 620.3 474.6 L 623.0 474.5 L 625.7 474.4 L 628.4 474.3 L 631.1 474.3 L 633.9 474.3 L 636.6 474.3 L 639.4 474.3 L 642.2 474.4 L 645.0 474.4 L 647.8 474.5 L 650.6 474.6 L 653.3 474.7 L 656.1 474.8 L 658.9 474.8 L 661.7 474.9 L 664.5 475.0 L 667.2 475.0 L 670.0 475.0 L 672.8 475.0 L 675.5 475.1 L 678.3 475.2 L 681.1 475.4 L 684.0 475.6 L 686.8 475.8 L 689.6 476.0 L 692.4 476.2 L 695.3 476.4 L 698.1 476.6 L 700.9 476.7 L 703.6 476.8 L 706.4 476.8 L 709.2 476.8 L 711.9 476.8 L 714.6 476.6 L 717.2 476.4 L 719.9 476.0 L 722.5 475.6 L 725.0 475.0 L 727.5 474.3 L 729.9 473.4 L 732.3 472.3 L 734.6 471.0 L 736.9 469.7 L 739.2 468.2 L 741.4 466.7 L 743.7 465.1 L 745.9 463.5 L 748.1 461.9 L 750.3 460.3 L 752.5 458.7 L 754.7 457.2 L 756.9 455.7 L 759.1 454.4 L 761.4 453.2 L 763.8 452.1 L 766.1 451.2 L 768.5 450.5 L 771.0 450.0 L 773.5 449.7 L 776.1 449.5 L 778.7 449.5 L 781.4 449.6 L 784.0 449.8 L 786.7 450.1 L 789.5 450.5 L 792.2 451.0 L 795.0 451.6 L 797.8 452.2 L 800.5 452.9 L 803.3 453.6 L 806.1 454.4 L 808.8 455.2 L 811.6 456.0 L 814.3 456.8 L 817.0 457.6 L 819.7 458.4 L 822.4 459.2 L 825.0 460.0 L 827.6 460.8 L 830.4 461.7 L 833.2 462.6 L 836.1 463.7 L 839.0 464.8 L 841.9 465.9 L 844.8 467.1 L 847.7 468.2 L 850.6 469.4 L 853.4 470.6 L 856.1 471.8 L 858.8 473.0 L 861.4 474.1 L 863.8 475.2 L 866.1 476.2 L 868.3 477.1 L 870.2 478.0 L 872.0 478.8 L 873.6 479.4 L 875.0 480.0 L 875.0 480.0',
  // Section 3
  'M 895.0 490.0 L 896.6 490.7 L 898.5 491.5 L 900.7 492.5 L 903.0 493.6 L 905.5 494.7 L 908.3 496.0 L 911.2 497.3 L 914.2 498.7 L 917.4 500.1 L 920.6 501.6 L 924.0 503.0 L 927.4 504.5 L 930.9 506.0 L 934.4 507.4 L 937.9 508.9 L 941.4 510.2 L 944.9 511.6 L 948.3 512.8 L 951.7 513.9 L 955.0 515.0 L 958.3 516.0 L 961.6 516.9 L 964.9 517.9 L 968.3 518.8 L 971.7 519.6 L 975.1 520.5 L 978.6 521.3 L 982.0 522.1 L 985.5 522.8 L 989.1 523.6 L 992.6 524.3 L 996.2 525.0 L 999.7 525.7 L 1003.3 526.3 L 1006.9 527.0 L 1010.5 527.6 L 1014.1 528.2 L 1017.8 528.8 L 1021.4 529.4 L 1025.0 530.0 L 1028.6 530.6 L 1032.3 531.2 L 1036.0 531.7 L 1039.8 532.3 L 1043.5 532.9 L 1047.3 533.4 L 1051.1 534.0 L 1054.9 534.5 L 1058.7 535.0 L 1062.5 535.4 L 1066.3 535.9 L 1070.1 536.3 L 1073.9 536.7 L 1077.7 537.0 L 1081.5 537.3 L 1085.2 537.5 L 1089.0 537.7 L 1092.7 537.9 L 1096.4 538.0 L 1100.0 538.0 L 1103.6 538.0 L 1107.2 538.0 L 1110.9 538.0 L 1114.5 538.0 L 1118.1 537.9 L 1121.7 537.8 L 1125.3 537.7 L 1128.8 537.6 L 1132.4 537.4 L 1135.9 537.1 L 1139.5 536.8 L 1143.0 536.4 L 1146.4 536.0 L 1149.9 535.4 L 1153.3 534.8 L 1156.7 534.0 L 1160.1 533.2 L 1163.4 532.2 L 1166.7 531.2 L 1170.0 530.0 L 1173.2 528.7 L 1176.5 527.3 L 1179.6 525.7 L 1182.8 524.1 L 1185.9 522.3 L 1189.0 520.5 L 1192.1 518.5 L 1195.2 516.5 L 1198.2 514.4 L 1201.2 512.2 L 1204.2 510.0 L 1207.2 507.7 L 1210.1 505.4 L 1213.0 503.0 L 1215.9 500.6 L 1218.8 498.1 L 1221.6 495.6 L 1224.5 493.1 L 1227.2 490.5 L 1230.0 488.0 L 1232.8 485.4 L 1235.5 482.7 L 1238.3 480.0 L 1241.1 477.2 L 1243.9 474.3 L 1246.7 471.4 L 1249.4 468.5 L 1252.2 465.4 L 1254.9 462.4 L 1257.5 459.3 L 1260.1 456.2 L 1262.6 453.1 L 1265.1 449.9 L 1267.5 446.8 L 1269.8 443.6 L 1272.1 440.5 L 1274.2 437.3 L 1276.3 434.2 L 1278.2 431.1 L 1280.0 428.0 L 1281.7 424.9 L 1283.4 421.8 L 1285.0 418.6 L 1286.5 415.4 L 1288.0 412.2 L 1289.4 408.9 L 1290.7 405.7 L 1292.0 402.4 L 1293.2 399.1 L 1294.2 395.9 L 1295.3 392.6 L 1296.2 389.4 L 1297.0 386.2 L 1297.7 383.0 L 1298.4 379.9 L 1298.9 376.8 L 1299.3 373.8 L 1299.7 370.8 L 1299.9 367.9 L 1300.0 365.0 L 1300.0 362.2 L 1299.8 359.4 L 1299.5 356.7 L 1299.1 354.0 L 1298.5 351.4 L 1297.8 348.7 L 1297.1 346.1 L 1296.2 343.6 L 1295.3 341.1 L 1294.2 338.6 L 1293.2 336.1 L 1292.0 333.7 L 1290.8 331.2 L 1289.6 328.9 L 1288.4 326.5 L 1287.1 324.2 L 1285.8 321.8 L 1284.5 319.5 L 1283.3 317.3 L 1282.0 315.0 L 1280.7 312.7 L 1279.1 310.5 L 1277.5 308.2 L 1275.7 305.9 L 1273.8 303.6 L 1271.8 301.3 L 1269.8 299.1 L 1267.7 296.8 L 1265.7 294.6 L 1263.6 292.5 L 1261.6 290.4 L 1259.7 288.4 L 1257.9 286.4 L 1256.2 284.5 L 1254.7 282.7 L 1253.3 280.9 L 1252.1 279.3 L 1251.2 277.7 L 1250.4 276.3 L 1250.0 275.0 L 1249.8 273.8 L 1249.8 272.8 L 1250.0 271.9 L 1250.4 271.1 L 1250.9 270.5 L 1251.5 269.9 L 1252.4 269.4 L 1253.3 269.0 L 1254.3 268.6 L 1255.5 268.3 L 1256.7 268.0 L 1258.1 267.8 L 1259.5 267.5 L 1260.9 267.3 L 1262.4 267.0 L 1263.9 266.7 L 1265.4 266.4 L 1267.0 266.0 L 1268.5 265.5 L 1270.0 265.0 L 1271.6 264.4 L 1273.4 263.8 L 1275.3 263.1 L 1277.4 262.4 L 1279.5 261.7 L 1281.8 260.9 L 1284.1 260.2 L 1286.5 259.4 L 1288.9 258.6 L 1291.2 257.9 L 1293.6 257.1 L 1295.9 256.4 L 1298.2 255.7 L 1300.3 255.0 L 1302.3 254.4 L 1304.2 253.8 L 1306.0 253.3 L 1307.5 252.8 L 1308.9 252.4 L 1310.0 252.0 L 1310.0 252.0',
  // Section 4
  'M 1324.0 246.0 L 1324.4 244.6 L 1324.9 242.9 L 1325.6 241.0 L 1326.4 238.9 L 1327.3 236.6 L 1328.3 234.1 L 1329.3 231.5 L 1330.3 228.7 L 1331.3 225.9 L 1332.3 223.0 L 1333.2 220.0 L 1334.1 217.1 L 1334.9 214.1 L 1335.5 211.1 L 1335.9 208.2 L 1336.2 205.3 L 1336.3 202.5 L 1336.1 199.9 L 1335.7 197.4 L 1335.0 195.0 L 1334.0 192.7 L 1332.9 190.5 L 1331.5 188.3 L 1330.0 186.1 L 1328.2 184.0 L 1326.3 181.9 L 1324.3 179.8 L 1322.1 177.7 L 1319.8 175.7 L 1317.4 173.7 L 1314.9 171.7 L 1312.3 169.8 L 1309.7 167.8 L 1307.0 165.9 L 1304.2 164.0 L 1301.4 162.2 L 1298.5 160.4 L 1295.7 158.5 L 1292.8 156.8 L 1290.0 155.0 L 1287.1 153.2 L 1284.1 151.4 L 1281.0 149.5 L 1277.9 147.6 L 1274.6 145.7 L 1271.3 143.8 L 1267.9 141.9 L 1264.4 140.0 L 1260.9 138.2 L 1257.4 136.4 L 1253.8 134.7 L 1250.2 133.1 L 1246.6 131.6 L 1243.1 130.2 L 1239.5 129.0 L 1235.9 127.8 L 1232.4 126.9 L 1228.9 126.1 L 1225.4 125.4 L 1222.0 125.0 L 1218.6 124.8 L 1215.2 124.7 L 1211.8 124.9 L 1208.4 125.2 L 1205.0 125.6 L 1201.6 126.2 L 1198.2 127.0 L 1194.8 127.8 L 1191.4 128.7 L 1188.1 129.8 L 1184.7 130.8 L 1181.3 132.0 L 1178.0 133.2 L 1174.6 134.5 L 1171.3 135.7 L 1168.0 137.0 L 1164.7 138.3 L 1161.5 139.6 L 1158.2 140.8 L 1155.0 142.0 L 1151.8 143.2 L 1148.6 144.5 L 1145.5 145.9 L 1142.4 147.4 L 1139.3 148.9 L 1136.2 150.5 L 1133.1 152.1 L 1130.1 153.7 L 1127.0 155.4 L 1124.0 157.1 L 1121.0 158.7 L 1118.0 160.4 L 1115.0 162.0 L 1112.0 163.6 L 1109.0 165.2 L 1106.0 166.7 L 1103.0 168.1 L 1100.0 169.5 L 1097.0 170.8 L 1094.0 172.0 L 1091.0 173.1 L 1088.0 174.3 L 1085.0 175.3 L 1082.0 176.4 L 1079.0 177.4 L 1076.0 178.4 L 1073.0 179.4 L 1070.1 180.3 L 1067.1 181.2 L 1064.1 182.1 L 1061.2 182.9 L 1058.2 183.6 L 1055.3 184.4 L 1052.3 185.0 L 1049.4 185.7 L 1046.5 186.2 L 1043.6 186.8 L 1040.7 187.2 L 1037.9 187.6 L 1035.0 188.0 L 1032.1 188.3 L 1029.1 188.5 L 1026.0 188.6 L 1022.9 188.6 L 1019.7 188.5 L 1016.5 188.4 L 1013.3 188.2 L 1010.1 188.0 L 1006.9 187.8 L 1003.8 187.5 L 1000.8 187.2 L 997.8 186.9 L 995.0 186.6 L 992.3 186.3 L 989.8 186.0 L 987.4 185.7 L 985.2 185.5 L 983.3 185.3 L 981.5 185.1 L 980.0 185.0 L 980.0 185.0',
  // Section 5
  'M 965.0 185.0 L 963.4 185.5 L 961.5 186.0 L 959.3 186.7 L 956.9 187.4 L 954.3 188.1 L 951.6 189.0 L 948.6 189.9 L 945.6 190.8 L 942.4 191.7 L 939.1 192.7 L 935.7 193.7 L 932.2 194.7 L 928.8 195.7 L 925.3 196.7 L 921.8 197.6 L 918.3 198.6 L 914.8 199.5 L 911.5 200.4 L 908.2 201.2 L 905.0 202.0 L 901.9 202.7 L 898.7 203.5 L 895.5 204.2 L 892.3 205.0 L 889.1 205.7 L 885.9 206.4 L 882.6 207.2 L 879.4 207.9 L 876.1 208.6 L 872.8 209.2 L 869.5 209.9 L 866.2 210.6 L 862.9 211.2 L 859.7 211.8 L 856.4 212.4 L 853.1 213.0 L 849.8 213.5 L 846.5 214.0 L 843.3 214.5 L 840.0 215.0 L 836.8 215.4 L 833.5 215.8 L 830.2 216.2 L 827.0 216.6 L 823.8 216.9 L 820.5 217.2 L 817.2 217.5 L 814.0 217.7 L 810.8 218.0 L 807.5 218.2 L 804.2 218.4 L 801.0 218.6 L 797.8 218.8 L 794.5 219.0 L 791.2 219.1 L 788.0 219.3 L 784.8 219.5 L 781.5 219.7 L 778.2 219.8 L 775.0 220.0 L 771.7 220.2 L 768.5 220.3 L 765.2 220.4 L 761.8 220.5 L 758.5 220.5 L 755.2 220.6 L 751.9 220.6 L 748.5 220.6 L 745.2 220.7 L 741.9 220.7 L 738.6 220.7 L 735.3 220.8 L 732.0 220.8 L 728.8 220.9 L 725.5 221.0 L 722.4 221.1 L 719.2 221.3 L 716.1 221.5 L 713.0 221.7 L 710.0 222.0 L 707.0 222.3 L 704.1 222.7 L 701.2 223.2 L 698.3 223.6 L 695.4 224.2 L 692.6 224.7 L 689.8 225.3 L 687.0 225.9 L 684.3 226.5 L 681.6 227.1 L 678.9 227.7 L 676.2 228.3 L 673.5 228.9 L 670.8 229.5 L 668.2 230.0 L 665.5 230.5 L 662.9 231.0 L 660.3 231.4 L 657.6 231.7 L 655.0 232.0 L 652.4 232.2 L 649.7 232.4 L 647.1 232.6 L 644.5 232.8 L 641.8 232.9 L 639.2 233.1 L 636.6 233.1 L 634.0 233.2 L 631.4 233.2 L 628.9 233.2 L 626.3 233.2 L 623.8 233.2 L 621.3 233.1 L 618.9 233.1 L 616.5 232.9 L 614.1 232.8 L 611.7 232.6 L 609.5 232.4 L 607.2 232.2 L 605.0 232.0 L 602.9 231.7 L 600.8 231.4 L 598.7 231.0 L 596.7 230.6 L 594.7 230.2 L 592.8 229.7 L 590.9 229.2 L 589.1 228.7 L 587.2 228.2 L 585.4 227.6 L 583.7 227.1 L 581.9 226.5 L 580.1 225.9 L 578.4 225.3 L 576.7 224.7 L 574.9 224.2 L 573.2 223.6 L 571.5 223.0 L 569.7 222.5 L 568.0 222.0 L 566.2 221.5 L 564.5 221.0 L 562.7 220.4 L 560.9 219.9 L 559.1 219.4 L 557.3 218.8 L 555.5 218.3 L 553.7 217.7 L 551.9 217.2 L 550.2 216.6 L 548.5 216.1 L 546.8 215.6 L 545.1 215.1 L 543.5 214.6 L 542.0 214.1 L 540.4 213.6 L 539.0 213.2 L 537.6 212.8 L 536.3 212.4 L 535.0 212.0 L 533.8 211.7 L 532.6 211.3 L 531.5 211.0 L 530.5 210.8 L 529.4 210.5 L 528.4 210.2 L 527.5 210.0 L 526.6 209.8 L 525.8 209.6 L 524.9 209.4 L 524.2 209.2 L 523.4 209.0 L 522.7 208.9 L 522.1 208.7 L 521.5 208.6 L 520.9 208.4 L 520.4 208.3 L 519.9 208.2 L 519.4 208.1 L 519.0 208.0 L 519.0 208.0',
];

export interface LevelCoordinate {
  stageNumber: number;
  levelNumber: number;
  id: string;
  pixelX: number;
  pixelY: number;
  xPct: number;
  yPct: number;
}

/**
 * 50 Calibrated Level Nodes placed evenly by arc-length along the continuous golden road.
 */
export const CALIBRATED_LEVEL_COORDINATES: LevelCoordinate[] = [
  { stageNumber: 1, levelNumber: 1, id: '1-1', pixelX: 766.8, pixelY: 806.0, xPct: 45.86, yPct: 85.65 },
  { stageNumber: 1, levelNumber: 2, id: '1-2', pixelX: 663.8, pixelY: 776.0, xPct: 39.7, yPct: 82.47 },
  { stageNumber: 1, levelNumber: 3, id: '1-3', pixelX: 565.7, pixelY: 759.8, xPct: 33.83, yPct: 80.74 },
  { stageNumber: 1, levelNumber: 4, id: '1-4', pixelX: 476.4, pixelY: 732.7, xPct: 28.49, yPct: 77.86 },
  { stageNumber: 1, levelNumber: 5, id: '1-5', pixelX: 380.1, pixelY: 725.1, xPct: 22.73, yPct: 77.06 },
  { stageNumber: 1, levelNumber: 6, id: '1-6', pixelX: 284.0, pixelY: 697.7, xPct: 16.99, yPct: 74.14 },
  { stageNumber: 1, levelNumber: 7, id: '1-7', pixelX: 220.7, pixelY: 639.3, xPct: 13.2, yPct: 67.94 },
  { stageNumber: 1, levelNumber: 8, id: '1-8', pixelX: 217.0, pixelY: 548.3, xPct: 12.98, yPct: 58.27 },
  { stageNumber: 1, levelNumber: 9, id: '1-9', pixelX: 322.7, pixelY: 548.5, xPct: 19.3, yPct: 58.29 },
  { stageNumber: 1, levelNumber: 10, id: '1-10', pixelX: 420.5, pixelY: 549.9, xPct: 25.15, yPct: 58.44 },
  { stageNumber: 2, levelNumber: 1, id: '2-1', pixelX: 471.1, pixelY: 530.1, xPct: 28.18, yPct: 56.33 },
  { stageNumber: 2, levelNumber: 2, id: '2-2', pixelX: 520.5, pixelY: 512.9, xPct: 31.13, yPct: 54.51 },
  { stageNumber: 2, levelNumber: 3, id: '2-3', pixelX: 559.0, pixelY: 486.8, xPct: 33.43, yPct: 51.73 },
  { stageNumber: 2, levelNumber: 4, id: '2-4', pixelX: 606.2, pixelY: 480.4, xPct: 36.26, yPct: 51.05 },
  { stageNumber: 2, levelNumber: 5, id: '2-5', pixelX: 643.8, pixelY: 470.5, xPct: 38.5, yPct: 50.0 },
  { stageNumber: 2, levelNumber: 6, id: '2-6', pixelX: 689.5, pixelY: 478.3, xPct: 41.24, yPct: 50.83 },
  { stageNumber: 2, levelNumber: 7, id: '2-7', pixelX: 736.7, pixelY: 471.2, xPct: 44.06, yPct: 50.07 },
  { stageNumber: 2, levelNumber: 8, id: '2-8', pixelX: 773.9, pixelY: 449.5, xPct: 46.29, yPct: 47.77 },
  { stageNumber: 2, levelNumber: 9, id: '2-9', pixelX: 818.4, pixelY: 458.2, xPct: 48.95, yPct: 48.69 },
  { stageNumber: 2, levelNumber: 10, id: '2-10', pixelX: 861.1, pixelY: 472.7, xPct: 51.5, yPct: 50.23 },
  { stageNumber: 3, levelNumber: 1, id: '3-1', pixelX: 906.4, pixelY: 492.9, xPct: 54.21, yPct: 52.38 },
  { stageNumber: 3, levelNumber: 2, id: '3-2', pixelX: 978.2, pixelY: 519.9, xPct: 58.5, yPct: 55.25 },
  { stageNumber: 3, levelNumber: 3, id: '3-3', pixelX: 1049.2, pixelY: 532.4, xPct: 62.75, yPct: 56.58 },
  { stageNumber: 3, levelNumber: 4, id: '3-4', pixelX: 1114.1, pixelY: 537.9, xPct: 66.63, yPct: 57.16 },
  { stageNumber: 3, levelNumber: 5, id: '3-5', pixelX: 1190.5, pixelY: 524.0, xPct: 71.2, yPct: 55.69 },
  { stageNumber: 3, levelNumber: 6, id: '3-6', pixelX: 1241.4, pixelY: 480.9, xPct: 74.25, yPct: 51.11 },
  { stageNumber: 3, levelNumber: 7, id: '3-7', pixelX: 1280.1, pixelY: 423.4, xPct: 76.56, yPct: 44.99 },
  { stageNumber: 3, levelNumber: 8, id: '3-8', pixelX: 1294.6, pixelY: 348.0, xPct: 77.43, yPct: 36.98 },
  { stageNumber: 3, levelNumber: 9, id: '3-9', pixelX: 1258.7, pixelY: 289.6, xPct: 75.28, yPct: 30.78 },
  { stageNumber: 3, levelNumber: 10, id: '3-10', pixelX: 1289.9, pixelY: 260.0, xPct: 77.15, yPct: 27.63 },
  { stageNumber: 4, levelNumber: 1, id: '4-1', pixelX: 1326.7, pixelY: 234.6, xPct: 79.35, yPct: 24.93 },
  { stageNumber: 4, levelNumber: 2, id: '4-2', pixelX: 1332.0, pixelY: 189.7, xPct: 79.67, yPct: 20.16 },
  { stageNumber: 4, levelNumber: 3, id: '4-3', pixelX: 1302.1, pixelY: 161.1, xPct: 77.88, yPct: 17.12 },
  { stageNumber: 4, levelNumber: 4, id: '4-4', pixelX: 1261.6, pixelY: 134.6, xPct: 75.45, yPct: 14.3 },
  { stageNumber: 4, levelNumber: 5, id: '4-5', pixelX: 1212.8, pixelY: 128.8, xPct: 72.54, yPct: 13.69 },
  { stageNumber: 4, levelNumber: 6, id: '4-6', pixelX: 1165.9, pixelY: 136.1, xPct: 69.73, yPct: 14.46 },
  { stageNumber: 4, levelNumber: 7, id: '4-7', pixelX: 1129.3, pixelY: 152.3, xPct: 67.54, yPct: 16.18 },
  { stageNumber: 4, levelNumber: 8, id: '4-8', pixelX: 1082.9, pixelY: 172.1, xPct: 64.77, yPct: 18.29 },
  { stageNumber: 4, levelNumber: 9, id: '4-9', pixelX: 1033.7, pixelY: 186.7, xPct: 61.82, yPct: 19.84 },
  { stageNumber: 4, levelNumber: 10, id: '4-10', pixelX: 993.0, pixelY: 184.1, xPct: 59.39, yPct: 19.56 },
  { stageNumber: 5, levelNumber: 1, id: '5-1', pixelX: 950.1, pixelY: 192.2, xPct: 56.82, yPct: 20.43 },
  { stageNumber: 5, levelNumber: 2, id: '5-2', pixelX: 904.0, pixelY: 205.3, xPct: 54.07, yPct: 21.82 },
  { stageNumber: 5, levelNumber: 3, id: '5-3', pixelX: 858.1, pixelY: 214.5, xPct: 51.32, yPct: 22.79 },
  { stageNumber: 5, levelNumber: 4, id: '5-4', pixelX: 817.6, pixelY: 215.8, xPct: 48.9, yPct: 22.93 },
  { stageNumber: 5, levelNumber: 5, id: '5-5', pixelX: 762.7, pixelY: 217.4, xPct: 45.62, yPct: 23.1 },
  { stageNumber: 5, levelNumber: 6, id: '5-6', pixelX: 713.8, pixelY: 217.4, xPct: 42.69, yPct: 23.1 },
  { stageNumber: 5, levelNumber: 7, id: '5-7', pixelX: 674.6, pixelY: 226.5, xPct: 40.35, yPct: 24.07 },
  { stageNumber: 5, levelNumber: 8, id: '5-8', pixelX: 622.9, pixelY: 237.2, xPct: 37.25, yPct: 25.21 },
  { stageNumber: 5, levelNumber: 9, id: '5-9', pixelX: 580.0, pixelY: 223.5, xPct: 34.69, yPct: 23.75 },
  { stageNumber: 5, levelNumber: 10, id: '5-10', pixelX: 531.0, pixelY: 212.6, xPct: 31.76, yPct: 22.59 },
];

/**
 * Returns [pixelX, pixelY] tuple for all 50 levels for backward compatibility
 */
export function getCalibratedLevelCoordinatesPx(): Array<[number, number]> {
  return CALIBRATED_LEVEL_COORDINATES.map((c) => [c.pixelX, c.pixelY]);
}
