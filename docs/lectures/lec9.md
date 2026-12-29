---
title: 形态学图像处理
sidebar:
  order: 9
---

> Chapter 9: Morphological Image Processing

**数学形态学 (Mathematical Morphology)** 建立在集合论基础上，用一个小尺寸探针——**结构元 (Structuring Element, SE)** $B$——在图像集合 $A$ 上滑动探测，专门用于提取形状、骨架、边界和滤除特定尺度的结构噪点。

## 集合基础与二值形态学

给定集合 $A$ 与结构元 $B$（需明确标出**原点 (Origin)**）：

- **平移 (Translation)**：$B_z = \{b + z \mid b \in B\}$
- **反射 (Reflection)**：$\hat{B} = \{-b \mid b \in B\}$（绕原点旋转 $180^\circ$）
- **补集 (Complement)**：$A^c = \{w \mid w \notin A\}$

### 腐蚀 (Erosion) 与膨胀 (Dilation)

- **腐蚀 (Erosion)** $A \ominus B$：把 $B$ 的原点放到 $z$ 处，当且仅当 _整个 $B_z$ 完全落入 $A$ 内部_ 时，保留像素 $z$：

  $$
  A \ominus B = \{z \mid B_z \subseteq A\} = \{z \mid B_z \cap A^c = \emptyset\}
  $$

  效果：_收缩/变瘦_ 前景目标，抹掉比结构元更细小的毛刺与孤立白点。

- **膨胀 (Dilation)** $A \oplus B$：把反射后的 $\hat{B}$ 的原点放到 $z$ 处，只要 $\hat{B}\_z$ 与 $A$ 有至少一个交集像素，就保留 $z$：

  $$
  A \oplus B = \{z \mid \hat{B}_z \cap A \neq \emptyset\}
  $$

  效果：_扩张/变粗_ 前景目标，桥接窄缝隙、填补细小孔洞。

> [!TIP]
> 手算避坑：做腐蚀时用原始 $B$（不翻转），要求“全覆盖”；做膨胀时务必先对 $B$ 做 _$180^\circ$ 反射得 $\hat{B}$_（若 $B$ 不对称，比如考题里常出现的 L 形结构元，忘翻转会直接算错），或者等价地理解成“把原始 $B$ 的原点依次盖到 $A$ 的每个前景像素上，取所有落点的并集”。

![腐蚀滤除小尺寸方块后再膨胀恢复大目标的效果对比](./assets/lec9-erosion-dilation.png)

### 开运算 (Opening) 与闭运算 (Closing)

- **开运算 (Opening)** $A \circ B$：先腐蚀，后膨胀：

  $$
  A \circ B = (A \ominus B) \oplus B = \bigcup \{B_z \mid B_z \subseteq A\}
  $$

  几何直觉：把 $B$ 放在 $A$ _内部_ 贴着轮廓滚一圈，$B$ 滚不到的尖角与细颈全被切掉。
  效果：_平滑轮廓、断开狭窄连接（地峡）、消除细小毛刺与孤立亮点_，且满足 $A \circ B \subseteq A$。

- **闭运算 (Closing)** $A \bullet B$：先膨胀，后腐蚀：

  $$
  A \bullet B = (A \oplus B) \ominus B
  $$

  几何直觉：把 $B$ 放在 $A$ _外部_ 贴着轮廓滚一圈，$B$ 滚不进去的凹槽与小孔全被填平。
  效果：_桥接狭窄断裂、填充小孔洞与细长海湾_，且满足 $A \subseteq A \bullet B$。

![指纹图像经形态学开运算与闭运算组合去噪的经典示例](./assets/lec9-fingerprint-morph.png)

### 重要代数性质

- 交换律与结合律：$A \oplus B = B \oplus A$；$(A \oplus B_1) \oplus B_2 = A \oplus (B_1 \oplus B_2)$。
- **结构元分解 (Structuring Element Decomposition)**（加速大核计算）：$(A \ominus B_1) \ominus B_2 = A \ominus (B_1 \oplus B_2)$。
- **幂等性 (Idempotence)**：重复做多次开运算或闭运算结果不再变化：$(A \circ B) \circ B = A \circ B$，$(A \bullet B) \bullet B = A \bullet B$。
- **对偶性 (Duality)**：对前景做腐蚀等价于对背景做膨胀再取补：

  $$
  \begin{aligned}
  (A \ominus B)^c &= A^c \oplus \hat{B} \\[4pt]
  (A \oplus B)^c &= A^c \ominus \hat{B} \\[4pt]
  (A \circ B)^c &= A^c \bullet \hat{B}
  \end{aligned}
  $$

### 击中-击不中变换 (Hit-or-Miss Transformation, HMT)

用于精确匹配同时满足“前景长这样、背景长那样”的局部形状模板。定义由一对互不相交的结构元组成的模板 $T = (T_1, T_2)$（$T_1$ 匹配前景 `1`，$T_2$ 匹配背景 `0`，其余位置为无关项 Don't Care）：

$$
A \circledast T = (A \ominus T_1) \cap (A^c \ominus T_2) = (A \ominus T_1) - (A \oplus \hat{T}_2)
$$

> [!NOTE]
> 关于单个 $3\times 3$ HMT 能否等价实现腐蚀或开运算的真题辨析，见 [2025 年期末真题解析 Q4](../papers/2025.md)。

## 经典二值形态学算法

| 算法                       | 核心公式 / 机制                        | 效果与说明                                                                                           |
| :------------------------- | :------------------------------------- | :--------------------------------------------------------------------------------------------------- |
| **边界提取 (Boundary)**    | $\beta(A) = A - (A \ominus B)$         | 内边界（也可用 $(A \oplus B) - A$ 取外边界）                                                         |
| **细化 (Thinning)**        | $A \otimes B = A - (A \circledast B)$  | 依次用旋转的 8 个 $3\times 3$ 模板 $\{B^1,\dots,B^8\}$ 反复剥离边界，保留 _最小连通的 1 像素宽骨架_ |
| **收缩 (Shrinking)**       | 类似细化，但允许消除端点               | 无孔洞连通体最终坍缩为质心附近的 _单个像素点_；有孔洞目标坍缩为单像素闭合环                         |
| **粗化 (Thickening)**      | $A \odot B = A \cup (A \circledast B)$ | 细化的对偶运算（等价于对背景 $A^c$ 做细化）                                                          |
| **骨架提取 (MAT)**         | 草原火灾模型 (Prairie Fire)            | 从边界同时向内等速点火，火焰相遇熄灭的**淬灭点 (Quench Points)** 构成中轴骨架                        |
| 孔洞填充 / 凸壳 / 裁剪 | 迭代条件膨胀 / HMT 序列                | 分别用于填封闭空洞、求最小凸包、剪除细化残留的寄生毛刺 (Spurs)                                       |

## 灰度形态学 (Gray-Scale Morphology)

将二值逻辑的 `AND / OR` 推广为实数域的 `min / max`，即可直接处理灰度图像 $f(x,y)$（结构元 $b(s,t)$ 可为平坦型 Flat 或非平坦型 Non-flat）：

$$
\begin{aligned}
(f \ominus b)(x,y) &= \min_{(s,t) \in D_b} \big\{ f(x+s,\, y+t) - b(s,t) \big\} \\[6pt]
(f \oplus b)(x,y) &= \max_{(s,t) \in D_b} \big\{ f(x-s,\, y-t) + b(s,t) \big\}
\end{aligned}
$$

对于最常用的**平坦结构元 (Flat Structuring Element)**（$b(s,t) = 0$），灰度腐蚀就是 _局部最小值滤波_（画面变暗、压缩亮细节），灰度膨胀就是 _局部最大值滤波_（画面变亮、压缩暗细节）。

### 三个高频灰度形态学算子

1. 灰度开/闭运算：
   - **灰度开运算 (Grayscale Opening)** $f \circ b$：削平比结构元小的 _高亮尖峰_，基本保留暗部与大亮块；
   - **灰度闭运算 (Grayscale Closing)** $f \bullet b$：填平比结构元小的 _暗谷/黑点_，基本保留亮部。
2. **形态学梯度 (Morphological Gradient)**：
   $$g = (f \oplus b) - (f \ominus b)$$
   突出灰度剧烈变化的边界，类似无方向性的边缘检测。

   ![灰度形态学膨胀、腐蚀与形态学梯度提取边界效果对比](./assets/lec9-morph-gradient.png)

3. **顶帽变换与底帽变换 (Top-Hat & Bottom-Hat)**：

   $$
   \begin{aligned}
   T_{\text{hat}}(f) &= f - (f \circ b) \qquad (\text{白顶帽：提取暗背景上的小亮目标}) \\[4pt]
   B_{\text{hat}}(f) &= (f \bullet b) - f \qquad (\text{黑底帽：提取亮背景上的小暗目标})
   \end{aligned}
   $$

   _光照不均校正神器_：当画面存在严重缓慢渐变阴影（如米粒图背景左暗右亮）导致全局阈值失效时，先用大于目标尺寸的圆盘做灰度开运算 $f \circ b$ 估算出纯背景光照图，再用原图减去它（即 **顶帽变换 (Top-Hat Transformation)**），即可一键拉平背景，随后直接用 Otsu 就能完美分割。

   ![米粒图像经白顶帽变换校正不均光照后的 Otsu 分割对比](./assets/lec9-tophat-rice.png)
