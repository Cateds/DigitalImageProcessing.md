---
title: 公式汇总
sidebar:
  order: 1
---

> UESTC4035 Digital Image Processing & Application 期末速查公式表

## 视觉特性与色彩空间 (Ch.2)

- **韦伯分数 (Weber Fraction)**：

  $$
  \frac{\Delta I}{I} \approx 2\%
  $$

- **RGB $\leftrightarrow$ CMY / CMYK**：

  $$
  \begin{aligned}
  C &= 1 - R, & M &= 1 - G, & Y &= 1 - B \\[4pt]
  K_b &= \min(1-R,\ 1-G,\ 1-B)
  \end{aligned}
  $$

- **RGB $\to$ HSI**（$R, G, B \in [0, 1]$）：

  $$
  \begin{aligned}
  I &= \frac{1}{3}(R + G + B) \\[4pt]
  S &= 1 - \frac{3}{R + G + B}\min(R, G, B) \\[6pt]
  \theta &= \arccos\!\left\{\frac{\frac{1}{2}[(R-G)+(R-B)]}{\sqrt{(R-G)^2+(R-B)(G-B)+\epsilon}}\right\} \\[6pt]
  H &= \begin{cases} \theta, & B \le G \\ 360^\circ - \theta, & B > G \end{cases}
  \end{aligned}
  $$

- **HSI $\to$ RGB**（$q = \lfloor H/120^\circ \rfloor,\ H' = H \bmod 120^\circ$）：

  $$
  \begin{aligned}
  X &= I\!\left[1 + \frac{S\cos H'}{\cos(60^\circ - H')}\right] \\[4pt]
  Y &= I(1 - S), \qquad Z = 3I - (X + Y)
  \end{aligned}
  $$

  扇区分配：$q=0 \to (X,Z,Y)$，$q=1 \to (Y,X,Z)$，$q=2 \to (Z,Y,X)$。

## 图像数字化：采样与量化 (Ch.3)

- **存储空间与客观评价**：

  $$
  \begin{aligned}
  \text{Bytes} &= \frac{M \cdot N \cdot k}{8} \\[6pt]
  e_{\text{rms}} &= \sqrt{\frac{1}{MN}\sum_{i=0}^{N-1}\sum_{j=0}^{M-1}\big(f(i,j) - \hat{f}(i,j)\big)^2}
  \end{aligned}
  $$

- **二维采样定理与广义采样矩阵**：

  $$
  \begin{aligned}
  f_{s,x} &> 2 f_{m,x}, \qquad f_{s,y} > 2 f_{m,y} \\[4pt]
  U^T V &= 2\pi I, \qquad \text{S.D.} = \frac{1}{|\det V|} = \frac{|\det U|}{4\pi^2}
  \end{aligned}
  $$

  相对矩形采样密度比：六边形 $\frac{\sqrt{3}}{2} \approx 0.866$（省 13.4%），交错/梅花 $\frac{1}{2}$ （省 50%）。

- **Lloyd-Max 最优标量量化器**：

  $$
  \begin{aligned}
  q_i &= \frac{\int_{z_i}^{z_{i+1}} z\,p(z)\,\mathrm{d}z}{\int_{z_i}^{z_{i+1}} p(z)\,\mathrm{d}z} \qquad (\text{质心条件}) \\[6pt]
  z_i &= \frac{q_{i-1} + q_i}{2} \qquad (\text{中点条件}) \\[4pt]
  \epsilon_{\text{uniform}}^2 &= \frac{L^2}{12} \qquad (\text{均匀量化特例})
  \end{aligned}
  $$

## 空间域与频域增强 (Ch.4)

- **相关 vs. 卷积**：

  $$
  \begin{aligned}
  (w \star f)(x,y) &= \sum_{s=-a}^{a}\sum_{t=-b}^{b} w(s,t)\, f(x+s,\ y+t) \\[6pt]
  (w * f)(x,y) &= \sum_{s=-a}^{a}\sum_{t=-b}^{b} w(s,t)\, f(x-s,\ y-t)
  \end{aligned}
  $$

- **离散直方图均衡 (HE)**：

  $$
  \begin{aligned}
  p_r(r_k) &= \frac{n_k}{MN} \\[4pt]
  s_k &= (L - 1)\sum_{j=0}^{k} p_r(r_j), \qquad \hat{s}_k = \operatorname{round}(s_k)
  \end{aligned}
  $$

- **拉普拉斯算子与单步锐化核**：

  $$
  \begin{aligned}
  \nabla^2 f &\approx f(x+1,y)+f(x-1,y)+f(x,y+1)+f(x,y-1)-4f(x,y) \\[4pt]
  g(x,y) &= f(x,y) - \nabla^2 f(x,y) \longleftrightarrow \begin{bmatrix} 0 & -1 & 0 \\ -1 & 5 & -1 \\ 0 & -1 & 0 \end{bmatrix}
  \end{aligned}
  $$

- **非锐化掩蔽 / 高提升滤波**：

  $$
  f' = f + k\,(f - \bar{f}) \qquad (k=1\text{ 非锐化},\ k>1\text{ 高提升})
  $$

- **频域低通滤波器**（高通取 $H_{\text{HP}} = 1 - H_{\text{LP}}$）：

  $$
  \begin{aligned}
  H_{\text{BLPF}}(u,v) &= \frac{1}{1 + \big[D(u,v)/D_0\big]^{2n}} \\[6pt]
  H_{\text{GLPF}}(u,v) &= \exp\!\left(-\frac{D^2(u,v)}{2D_0^2}\right)
  \end{aligned}
  $$

## 图像变换 (Ch.5)

- **2D DFT（酉形式）与核心性质**：

  $$
  \begin{aligned}
  F(u,v) &= \frac{1}{\sqrt{MN}} \sum_{x=0}^{M-1}\sum_{y=0}^{N-1} f(x,y)\, e^{-j2\pi\left(\frac{ux}{M}+\frac{vy}{N}\right)} \\[6pt]
  F(0,0) &= \sqrt{MN}\cdot \bar{f} \qquad (\text{无前缀系数时为 } MN\cdot\bar{f}) \\[4pt]
  \mathcal{F}\big\{f(x,y)(-1)^{x+y}\big\} &= F\!\left(u - \frac{M}{2},\ v - \frac{N}{2}\right)
  \end{aligned}
  $$

- **2D DCT-II**：

  $$
  \begin{aligned}
  F(u,v) &= C(u)C(v)\sqrt{\frac{4}{MN}} \sum_{x=0}^{M-1}\sum_{y=0}^{N-1} f(x,y) \\
  &\quad \times \cos\!\left[\frac{(2x+1)u\pi}{2M}\right]\cos\!\left[\frac{(2y+1)v\pi}{2N}\right]
  \end{aligned}
  $$

- **KLT / PCA 截断均方误差**：

  $$
  \begin{aligned}
  Y &= P(X - m_x), \qquad X = P^T Y + m_x \\[4pt]
  \epsilon_{\text{MSE}} &= \sum_{i=K+1}^{MN} \lambda_i
  \end{aligned}
  $$

## 图像压缩与数字水印 (Ch.6)

- **信息熵、平均码长、压缩比与编码效率**：

  $$
  \begin{aligned}
  H &= -\sum_{i} P(a_i)\log_2 P(a_i) \\[4pt]
  R &= \sum_{i} P(a_i) L_i, \qquad C = \frac{\lceil\log_2 L\rceil}{R}, \qquad \eta = \frac{H}{R}
  \end{aligned}
  $$

- **算术编码区间更新**：

  $$
  \begin{aligned}
  \Delta &= H - L \\
  H_{\text{new}} &= L + \Delta \cdot d_k, \qquad L_{\text{new}} = L + \Delta \cdot c_k
  \end{aligned}
  $$

- **数字水印**：

  $$
  \begin{aligned}
  f_w &= (1-\alpha)f + \alpha w \qquad (\text{可见}) \\[4pt]
  f_w &= 4\lfloor f/4\rfloor + \lfloor w/64\rfloor \qquad (\text{脆弱 LSB}) \\[4pt]
  c_i' &= c_i(1 + \alpha w_i) \qquad (\text{鲁棒 DCT})
  \end{aligned}
  $$

## 图像复原与几何变换 (Ch.7)

- **退化模型与匀速运动模糊**：

  $$
  \begin{aligned}
  G(u,v) &= H(u,v)F(u,v) + N(u,v) \\[4pt]
  H(u,v) &= \frac{T}{\pi(ua+vb)}\sin\big[\pi(ua+vb)\big]\, e^{-j\pi(ua+vb)}
  \end{aligned}
  $$

- **逆滤波、维纳滤波与约束最小二乘滤波 (CLSF)**：

  $$
  \begin{aligned}
  \hat{F}_{\text{inv}}(u,v) &= \frac{G(u,v)}{H(u,v)} = F(u,v) + \frac{N(u,v)}{H(u,v)} \\[6pt]
  \hat{F}_{\text{Wiener}}(u,v) &= \left[\frac{H^*(u,v)}{|H(u,v)|^2 + S_n(u,v)/S_f(u,v)}\right] G(u,v) \\[6pt]
  \hat{F}_{\text{CLSF}}(u,v) &= \left[\frac{H^*(u,v)}{|H(u,v)|^2 + \gamma|P_e(u,v)|^2}\right] G(u,v)
  \end{aligned}
  $$

- **绕任意点 $(\Delta x, \Delta y)$ 旋转 $\theta$ 的齐次矩阵**：

  $$
  M = T(\Delta x, \Delta y)\, R(\theta)\, T(-\Delta x, -\Delta y)
  $$

## 图像分割 (Ch.8)

- **基本全局迭代阈值**：

  $$
  T_{\text{new}} = \frac{1}{2}(\mu_1 + \mu_2)
  $$

- **Otsu 类间方差最大化**：

  $$
  \sigma_B^2(t) = P_1(t)\,P_2(t)\,\big[\mu_1(t) - \mu_2(t)\big]^2
  $$

- **霍夫变换极坐标形式**：

  $$
  x\cos\theta + y\sin\theta = \rho
  $$

## 形态学图像处理 (Ch.9)

- **二值基本运算与对偶性**：

  $$
  \begin{aligned}
  A \ominus B &= \{z \mid B_z \subseteq A\} \\[4pt]
  A \oplus B &= \{z \mid \hat{B}_z \cap A \neq \emptyset\} \\[4pt]
  A \circ B &= (A \ominus B) \oplus B, \qquad A \bullet B = (A \oplus B) \ominus B \\[4pt]
  A \circledast T &= (A \ominus T_1) \cap (A^c \ominus T_2) \\[4pt]
  (A \ominus B)^c &= A^c \oplus \hat{B}, \qquad (A \circ B)^c = A^c \bullet \hat{B}
  \end{aligned}
  $$

- **边界、形态学梯度、顶帽与底帽**：

  $$
  \begin{aligned}
  \beta(A) &= A - (A \ominus B) \\[4pt]
  \text{Grad}(f) &= (f \oplus b) - (f \ominus b) \\[4pt]
  T_{\text{hat}}(f) &= f - (f \circ b), \qquad B_{\text{hat}}(f) = (f \bullet b) - f
  \end{aligned}
  $$
