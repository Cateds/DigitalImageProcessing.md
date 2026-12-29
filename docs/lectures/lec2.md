---
title: 视觉特性与色彩空间
sidebar:
  order: 2
---

> Chapter 2 (2.1 – 2.3): Vision & Vision Properties

## 底层视觉与人眼生理结构

人类能感知的电磁波只占整个电磁频谱极窄的一段——_可见光波段约为 $380\text{ nm} \sim 780\text{ nm}$_（更短是紫外、X 射线，更长是近红外、热红外）。

如果拿数码相机类比人眼，组件几乎一一对应：

- **角膜 (Cornea)** + **晶状体 (Lens)** $\leftrightarrow$ 镜头组，负责折射与调焦；
- **虹膜 (Iris)** / **瞳孔 (Pupil)** $\leftrightarrow$ 光圈，调节进光量；
- **巩膜 (Sclera)** + **脉络膜 (Choroid)** $\leftrightarrow$ 机身外壳与暗箱遮光层；
- **视网膜 (Retina)** $\leftrightarrow$ CCD / CMOS 传感器；
- **黄斑 (Macula)** 与 **中央凹 (Fovea)** $\leftrightarrow$ 传感器正中央分辨率最高的区域；
- **视神经与视盘 (Optic Nerve / Blind Spot)** $\leftrightarrow$ 数据总线接口（视神经穿出处没有感光细胞，形成生理**盲点 (Blind Spot)**）；
- **视觉皮层 (Visual Cortex)** $\leftrightarrow$ ISP / DSP 图像处理器。

![人眼剖面结构示意图](./assets/lec2-eye-anatomy.png)

### 视杆细胞 vs. 视锥细胞

视网膜上有两类截然不同的光感受器，分工非常明确：

| 特性         | 视杆细胞 (Rods)                           | 视锥细胞 (Cones)                                                                            |
| :----------- | :---------------------------------------- | :------------------------------------------------------------------------------------------ |
| 形态与数量   | 细长，约 1.2 亿个                     | 粗短，约 600–700 万个                                                                   |
| 分布位置     | 广泛分布于视网膜周边                      | 高度集中在**中央凹 (Fovea)**                                                                |
| 视觉类型     | **暗视觉 (Scotopic Vision)**              | **明视觉 (Photopic Vision)**                                                                |
| 灵敏度       | 极高（靠**视紫红质 (Rhodopsin)** 放大信号） | 较低，需要充足光照                                                                          |
| 色彩感知     | **无色觉 (Achromatic)**，只管明暗         | **有色觉 (Chromatic)**，分 S / M / L 三种                                                   |
| 空间分辨率   | 低（多个视杆共享一条神经通路，集团连接）  | 极高（中央凹处几乎 1 对 1 神经连接）                                                        |
| 峰值响应波长 | 1 种，峰值约 $498\text{–}505\text{ nm}$   | S $\approx 420\text{ nm}$、M $\approx 534\text{ nm}$、L $\approx 564\text{ nm}$ |

> [!TIP]
> 两个经典小问题
>
> - 为什么海盗总戴一只眼罩？ 视杆细胞在强光下会被漂白，进入昏暗船舱需要数十分钟才能完成暗适应；戴眼罩等于提前把一只眼锁在暗视觉状态，钻进甲板下掀开眼罩就能立刻看清。另外，缺乏维生素 A 会影响视紫红质合成，导致夜盲症。
> - 为什么红绿灯选红、黄、绿？ 正好落在 M / L 视锥细胞灵敏度最高且光谱分离度最明显的波段。

### 视野分工与三色视觉

人眼视野从中心向外分辨率急剧下降：中央凹核心约 $5^\circ$（文字阅读区仅约 $2^\circ$），旁中心 $8^\circ$，黄斑区 $18^\circ$，周边视野可延伸至 $100^\circ\text{–}110^\circ$。不同信息的有效识别视角大致为：_文字 $2^\circ$、形状 $20^\circ$、颜色 $65^\circ$、运动 $90^\circ$_。

三种视锥细胞分别含有不同的视紫蓝质 (Iodopsins)，构成**三色视觉理论 (Trichromatic Theory)** 的生理基础；如果缺失其中一种或全部，就会出现二色视 (Dichromats) 或全色盲 (Monochromats)。

![视杆与三种视锥细胞的光谱灵敏度响应曲线](./assets/lec2-cone-response.png)

### 仿生工程：Bayer 阵列与去马赛克

数码相机的传感器本身只能测光强、不分辨颜色。为了用单块传感器拍出彩图，工程师在像素上方覆盖了一层**拜耳彩色滤光阵列 (Bayer Color Filter Array, CFA)**：

![Bayer 彩色滤光阵列 3D 示意图](./assets/lec2-bayer-cfa.png)

```text
G  R  G  R
B  G  B  G
G  R  G  R
B  G  B  G
```

- 为什么绿色占 50%，红蓝各占 25%？ 因为人眼对亮度细节的感知高度依赖绿色波段（明视觉灵敏度峰值在 $555\text{ nm}$ 附近）。
- 每个像素原始只记录 R/G/B 里的一个通道，需要通过邻域插值补全其余两个通道，这一步称为**去马赛克 (Demosaicing)**。

## 高层视觉与心理视觉特性

视觉不只是光学成像，还是**视觉思维 (Visual Thinking)**——大脑会主动调用先验经验去解释画面（比如 Ponzo 铁轨错觉里，同样长度的横杠放在铁轨远端会显得更长）。在图像处理中，下面几条心理视觉规律尤为重要：

### 对比度灵敏度与韦伯定律

人眼对物理光强的响应是 _非线性_ 的。设背景光强为 $I$，能被人眼刚刚察觉到的最小亮度增量（恰可察觉差 JND）为 $\Delta I$，在中等亮度范围内满足**韦伯分数 (Weber Fraction)**：

$$
\frac{\Delta I}{I} \approx 2\%
$$

也就是说，背景越亮，需要更大的物理亮度变化才能被看出来；视觉系统对亮度大致呈 _对数压缩_ 特性。

### 同时对比度与色适应

- **同时对比度 (Simultaneous Contrast)**：人眼感知的亮度强烈依赖周围环境。把两块灰度值完全相同的小方块分别放在纯黑和纯白背景上，黑底上的方块看起来明显更亮。
- **色适应 (Chromatic Adaptation)**：感知到的色调同样受周围光谱分布影响，人脑会自动做“白平衡”。

### 马赫带效应与侧抑制

观察相邻的均匀灰阶条带时，在明暗交界处，亮侧边缘看起来会更亮（上冲），暗侧边缘看起来会更暗（下冲）——这就是**马赫带效应 (Mach Band Effect)**。它说明 _感知亮度并不是物理亮度的单调函数_。

背后的神经机制是**侧抑制 (Lateral Inhibition)**：相邻感光细胞之间存在抑制性耦合，等效冲激响应 $h(n)$ 呈现“中心正、两侧负”的形状（例如 $1.0,\ 0.75,\ -0.20$），本质上相当于在边缘处做了一次高通/微分增强。

### 调制传递函数 (MTF / CSF)

人眼视觉系统 (HVS) 是 _非线性_ 且**各向异性 (Anisotropic)** 的（对水平/垂直条纹比对 $45^\circ$ 斜条纹更敏感）。在空间频率域中，HVS 的对比度灵敏度函数表现为**带通滤波器 (Band-pass Filter)**：

- 对极低频（缓慢渐变）和极高频（极细纹理）灵敏度都下降；
- 灵敏度峰值位于中频段（约 $3\text{–}5\text{ cycles/degree}$）。

### 临界闪烁频率 (CFF)

由于视网膜存在约 $0.1\text{–}0.4\text{ s}$ 的**视觉暂留 (Persistence of Vision)**，当闪烁频率超过**临界闪烁频率 (Critical Fusion Frequency, CFF)**（典型截止约 $50\text{ Hz}$，随环境亮度和空间频率变化）时，人眼就无法分辨单次闪烁而感知为连续光源；这也是电影帧率与似动现象 (Phi phenomenon / Beta movement) 成立的基础。

### 相对视见函数与单色视觉模型

人眼对不同波长光线的相对亮度响应由**相对视见函数 (Relative Luminous Efficiency Function)** $V(\lambda)$ 描述：

- 暗视觉（视杆细胞）峰值在 $505\text{ nm}$；
- 明视觉（视锥细胞）峰值在 $555\text{ nm}$。

把光学成像、光谱加权、非线性压缩和侧抑制串在一起，就得到经典的**单色视觉系统模型 (Monochrome Vision Model)**：

$$
\begin{aligned}
L(x,y,\lambda) &\xrightarrow[\text{光学系统}]{H_l(\xi_1,\xi_2)} \xrightarrow[\text{光谱加权}]{V(\lambda)} f(x,y) \\
&\xrightarrow[\text{非线性压缩}]{g(\cdot)} c(x,y) \xrightarrow[\text{侧抑制 (带通)}]{H(\xi_1,\xi_2)} b(x,y)
\end{aligned}
$$

其中 $f(x,y)$ 是视网膜上的物理亮度，$c(x,y)$ 是经对数/幂律压缩后的对比度响应，最终输出感知亮度 $b(x,y)$。

## 色度学与色彩空间

### 基本物理与主观量

区分三个容易混用的词：

- **辐射度 (Radiance)**：光源发出的总物理能量，单位瓦特 ($\text{W}$)；
- **光亮度 (Luminance)**：经人眼光谱灵敏度加权后感知到的能量，单位 $\text{cd/m}^2$；
- **明度 (Brightness)**：纯主观的心理感受，难以直接仪器测量。

完整描述一种颜色需要三个自由度：

$$
\begin{aligned}
\text{Color} &= \text{Brightness} + \text{Chromaticity} \\
\text{Chromaticity} &= \text{Hue (色调)} + \text{Saturation (饱和度)}
\end{aligned}
$$

### 格拉斯曼定律与同色异谱

**格拉斯曼公理 (Grassmann's Axioms)** 奠定了线性混色计算的基础：

1. 任意颜色都可以用不超过 3 种独立基色光匹配；
2. 颜色匹配关系在很宽的辐射度范围内保持成立；
3. 人眼无法从混合光中分辨出原始组成成分；
4. 混合光的总光亮度等于各组成光亮度之和。
   由此推导出颜色匹配的加法、减法与传递律。

**同色异谱 (Metamerism)** 是色度学里非常核心的概念：哪怕两束光的光谱分布完全不同（$f_1(\lambda) \neq f_2(\lambda)$），只要它们在三种视锥细胞上的积分响应全部相等：

$$
I_i(f_1) = I_i(f_2), \quad \text{where } I_i(f) = \int f(\lambda)\, V_i(\lambda)\,\mathrm{d}\lambda \quad (i = 1, 2, 3)
$$

人眼就会把它们看成 _完全相同的颜色_。显示器能仅用 R、G、B 三种窄带发光像素模拟自然界几乎所有连续光谱色彩，靠的正是同色异谱。

### CIE 1931 色度图与混色模型

- **CIE 1931 xy 色度图 (CIE 1931 Chromaticity Diagram)**：马蹄形凸区域包围了人眼可见的全部色域；外弧边界是 $380\text{–}700\text{ nm}$ 单色光谱轨迹 (Spectrum Locus)，底部直边是紫红线 (Line of Purples)，中心等能白点 $E$ 位于 $x = y = 1/3$。任意两种颜色混合的结果必然落在它们连线的线段上。
- **加色模型 (Additive, RGB)**：光叠加，红+绿+蓝=白，用于自发光设备（显示器、投影仪）。
- **减色模型 (Subtractive, CMY / CMYK)**：颜料吸收特定波长，青+品红+黄=黑，用于印刷与油墨。

![CIE 1931 xy 色度图与可见光谱轨迹](./assets/lec2-cie1931.png)

### 常用色彩空间及其转换

#### RGB 与 CMY / CMYK

归一化到 $[0, 1]$ 区间时，RGB 构成单位立方体。与 CMY 的关系直接取补：

$$
C = 1 - R, \qquad M = 1 - G, \qquad Y = 1 - B
$$

实际印刷中纯 CMY 叠印出的黑色既发灰又费墨，因此引入独立黑墨通道构成 **CMYK 减色模型 (Cyan, Magenta, Yellow, Key)**：

$$
K_b = \min(1-R,\ 1-G,\ 1-B)
$$

$$
\begin{aligned}
C &= 1 - R - u K_b, & M &= 1 - G - u K_b, \\
Y &= 1 - B - u K_b, & K &= b K_b \qquad (0 \le u, b \le 1)
\end{aligned}
$$

#### HSI 色彩空间

RGB 三个通道同时耦合了亮度和颜色信息，直接调对比度或滤波极易偏色。**HSI 色彩模型 (Hue, Saturation, Intensity)** 把亮度 $I$ 与色度 $(H, S)$ 彻底解耦，既符合人类直觉，也方便只对亮度通道做灰度增强算法。

![HSI 色彩空间几何模型（色调 H、饱和度 S 与亮度 I）](./assets/lec2-hsi-model.png)

1. RGB $\to$ HSI（假设 $R, G, B \in [0, 1]$）：

$$
I = \frac{1}{3}(R + G + B)
$$

$$
S = 1 - \frac{3}{R + G + B}\min(R, G, B)
$$

$$
\begin{aligned}
\theta &= \arccos\left\{ \frac{\frac{1}{2}\big[(R - G) + (R - B)\big]}{\sqrt{(R - G)^2 + (R - B)(G - B) + \epsilon}} \right\} \\[6pt]
H &= \begin{cases}
\theta, & B \le G \\
360^\circ - \theta, & B > G
\end{cases}
\end{aligned}
$$

2. HSI $\to$ RGB（设 $H \in [0^\circ, 360^\circ)$）：

先把色调按 $120^\circ$ 分成三个扇区，记 $H = 120^\circ \cdot q + H'$，其中 $q = \lfloor H / 120^\circ \rfloor \in \{0, 1, 2\}$，$H' = H \bmod 120^\circ \in [0^\circ, 120^\circ)$。定义三个中间量：

$$
\begin{aligned}
X &= I\left[1 + \frac{S \cos H'}{\cos(60^\circ - H')}\right] \\[4pt]
Y &= I(1 - S), \qquad Z = 3I - (X + Y)
\end{aligned}
$$

再按扇区 $q$ 把 $(X, Y, Z)$ 分配给 $(R, G, B)$：

| 扇区 $q$ |       色调范围 $H$        | $R$ | $G$ | $B$ |
| :------: | :-----------------------: | :-: | :-: | :-: |
|   $0$    |  $[0^\circ,\ 120^\circ)$  | $X$ | $Z$ | $Y$ |
|   $1$    | $[120^\circ,\ 240^\circ)$ | $Y$ | $X$ | $Z$ |
|   $2$    | $[240^\circ,\ 360^\circ)$ | $Z$ | $Y$ | $X$ |

> [!NOTE]
> 记忆技巧：每个扇区里，_最低分量永远是 $I(1-S)$_（即 $Y$），_主色分量是 $X$_（$q=0$ 主红、$q=1$ 主绿、$q=2$ 主蓝），剩下的第三个通道直接由 $R + G + B = 3I$ 补出来，完全不需要死背三套独立公式。
