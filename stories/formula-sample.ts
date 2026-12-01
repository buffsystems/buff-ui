// An answer with formulas (#1029), as the model wrote it on production — for the web's and the
// phone's stories alike: every delimiter, a formula wider than a phone, one that cannot be read,
// and the dollar signs that are not formulas.
export const FORMULA_ANSWER = String.raw`## Разложение 12 шаров по 4 коробкам

Число решений уравнения \(x_1+\dots+x_4=12\) в неотрицательных целых числах — «шары и перегородки»:

\[
\binom{12+4-1}{4-1}=\binom{15}{3}=455.
\]

Если в первой коробке не больше пяти шаров, считаем решения с ограничением

\[
x_1+x_2+x_3+x_4=12,\qquad 0\le x_1\le 5.
\]

Доля одного исхода равна $\frac{1}{455}$, а сумма всех $x_i$ постоянна: $$\sum_{i=1}^{4} x_i = 12.$$

Матрица перехода:

$$
A=\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix},\qquad \det A=-2.
$$

Формула шире телефона прокручивается в своей рамке:

\[
(a+b)^{8}=a^{8}+8a^{7}b+28a^{6}b^{2}+56a^{5}b^{3}+70a^{4}b^{4}+56a^{3}b^{5}+28a^{2}b^{6}+8ab^{7}+b^{8}
\]

Формула с ошибкой остаётся исходником целиком: \(\frac{a}{\).

А это не формулы: вход от $5 and $10, домашний каталог лежит в $HOME, а ${'`'}echo $PATH${'`'} и ${'`'}$x$${'`'} — код.
`

/** The same answer cut where a formula is still being written. */
export const FORMULA_ANSWER_OPEN = FORMULA_ANSWER.slice(
  0,
  FORMULA_ANSWER.indexOf('x_1+x_2+x_3+x_4=12') + 'x_1+x_2+x_3'.length,
)
