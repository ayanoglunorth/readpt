# Tileable paper tooth: a very faint, even warm grain (no blotches, fibres or specks: behind text they read as dirt).
# Output: assets/ui/grain.png
import numpy as np
from PIL import Image
N = 512
rng = np.random.default_rng(22)
def blur(a, s):  # wrap-around gaussian blur through FFT, so the tile repeats seamlessly
    f = np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None, :] ** 2
    return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi ** 2) * (s ** 2) * f)))
norm = lambda a: (a - a.min()) / (a.max() - a.min())
fine = norm(blur(rng.standard_normal((N, N)), 0.7))
alpha = 0.12 * (fine - 0.5).clip(0)
alpha = (alpha * 255).astype(np.uint8)
img = np.zeros((N, N, 4), np.uint8); img[..., 0], img[..., 1], img[..., 2] = 92, 66, 30; img[..., 3] = alpha
Image.fromarray(img, 'RGBA').save('assets/ui/grain.png', optimize=True)
