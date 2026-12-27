# Dream Atlas / Lightbound animated-film art direction

The hosted Dream Atlas keeps a stylized 3D animation silhouette with modeled
volume, a believable key/fill relationship, and a restrained film finish.
The previous full art-depth pass is available via `&art=depth`. The earlier
material pass remains `&art=first`, and the original is `&materials=classic`.
These switches affect presentation only; the offline source is unchanged.

- **Lightbound and departure platform:** a curved carriage roof, rounded teal
  upholstery with modeled headrests, warmer timber, low-level seat contact
  shadows, recessed light strips, and a layered procedural dawn sky. Shape and
  vertex-painted snow take the place of stacked conical tree bands outside.
- **Four Seasons Fields:** softened tree crowns and warmer directional light,
  with painted cloud layers in the sky shader over the existing terrain.
- **The Night Beyond:** illuminated windows reveal curtain and pane detail;
  the violet-blue night and amber window contrast are kept separately from day.
- **One Last Day:** less faceted vegetation, warmer sidelight and cooler shade.
- **Recursive Worlds:** bevels carry light along the original spiral route and
  the palette remains cool gray-green.
- **After the Bell:** rounded desk and stool edges, warm light directed through
  the window side, retaining the original classroom and exam interaction.

The renderer reuses the built-in depth pass for light spill and a small amount
of depth-aware contact shading on desktop medium/high. Play is not blurred.
Low quality and touch devices use direct drawing with the modeled assets and
lighting intact. New stationary geometry is batched and uses deterministic,
locally generated data; there are no photo backdrops, runtime CDN assets,
additional live lights, or new collisions. The existing alternate WBS runtime
scenes Last Summer and 2:17 AM aren't reauthored by this Atlas pass.

CI publishes a depth/film screenshot pair per destination and checks render
budgets, both touch orientations, and the station dialog in low quality. The
transition, movement, save and deployment regressions are still required.

## Hosted image quality

The static build and preview server both apply `hostedWorld` and `cinemaPage`.
Use those entry points when checking the hosted image. The bundled offline
HTML still renders its original assets.

- Atlas builds a tile at 128, 256 or 512 pixels per side for low, medium or
  high quality. Touch uses the smallest size. Larger wood, stone and asphalt
  tiles share one linear RG map for height and roughness. The colour map is
  sRGB. Comparison links keep the earlier painted tiles.
- The desktop film pass keeps linear highlights in RGBA16F through grading
  when the device supports float colour attachments. Auto uses this format
  up to 6 million pixels on devices reporting over 4 GiB of memory or no
  memory estimate. Explicit UHD keeps its own float preference. High quality
  adds 4× multisampling up to 2.1 million pixels when both attachments support
  it. Changing quality also replaces attachments at unchanged viewport sizes.
- Focus the camera on a desk with a bright window behind it. With the aperture
  open, the near edge should stay sharp. At zero aperture the lens taps are
  skipped. Compare the same view at low quality and with `&art=depth`.
- In the hub, move past the station lamps and switch the street sky. Reflected
  lights move with the view while contact shadows stay under the feet of the
  benches. The floor maps are baked once from permanent geometry before
  instancing. Platform Zero has its own map.
- Check the sea and the river from both ends of each passage. Distant ripples
  should fade smoothly. In ENDLESS, cross a road segment boundary and return.
  Nearby lamps and trees should retain their positions.

## Four Seasons and Lightbound valley

The hosted default uses local valley.js for the fields, departure platform and
train. Add `&art=legacy-film` to compare the previous rounded crowns and snow
discs. Existing depth, first and classic controls remain available. All foliage
textures are drawn locally at scene creation. Woody limbs use tapered meshes,
with alpha-tested sprays for leaves and grasses. The low-quality lake keeps the original
approximate reflection shader. Distant ridges are stationary and train terrain
wraps with the existing eight stops of scenery. Adjacent segments sample the
same periodic elevation and rail centerline at their shared edge.

The film browser check captures the west shore and the branch railway alongside
the train as well as the original fixed poses. Check the station controls on
touch screens and look for daylight leaking above the windows.

### Shore light

On medium and high quality, the hosted lake now renders a mirrored camera at
448 or 768 pixels per side. The reflected scene tracks camera position, yaw,
pitch and projection. Stationary views reuse the render target while ripples
continue. Layer 1 keeps the near grass out of the reflection. Low quality
retains the original analytic water. The desktop postprocess softens small
high-contrast edges in the fields and carriage views.

The rail pass projects the timetable sun against the window spacing on the
carriage surfaces. Ground shading below trees is baked at generation time,
so its orientation stays fixed. The distant branches and leaves use cutout
meshes, with bent leaf geometry added along the walking route.

### Starry River

Keep the spectrum on the canopy lip, glass shelves, countertop and threshold. Warm pendant bulbs separate the stools from the cool ceiling. Use the same exterior camera and physical doorway on both sides of the façade. Keep the bridge lamps amber.

### 透明之夜 · 河岸街角

以绿檐透明拱顶和红檐木书架区分桥头的两家店。保持中央桥轴、对岸 Starry River 的招牌和西侧观星台通道可见。验收时检查花房、书店、沿岸侧视、桥头以及入座后的真实窗景。近岸灯影采用程序化波纹，柜体暖光只作用于局部材质。

### Dream Atlas 004 · 日光回廊

托管版 floors.js 复用原控制器的 3.65 米层高、36 级踏步和六层窗口。椭圆楼板开洞与阻挡共享尺寸。首层为完整石地，窗外林地固定在地面，越过树梢后只见天空。拱窗、护栏、书架与叶片投光采用原创程序几何及画布纹理，参考照片未打包。使用 art=depth 可对照旧版。

从一层起依次为吃草的积分号、悬浮菠萝、水分子、原子钟摆、向上落雨的云、倒走的钟、甲烷分子和发芽的月亮。展品按绝对层号循环，动画按时间求值，不写入存档。水分子夹角取 104.5°，甲烷取正四面体。原子钟摆为装饰性机械模型，轨道不表示真实电子运动。

验收时以正面、仰视、竖屏及第九层复现检查。Chromium SwiftShader 896×540 初始视角采样 39 次绘制、78,911 个三角形。此值随可见展品变化，不代表手机帧率。
