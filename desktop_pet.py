#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
桌面宠物 - 情侣空间
特性: 透明窗口 / 无边框 / 始终置顶 / 拖拽 / 点击互动 / 对话气泡 / 右键菜单 / 滚轮缩放
"""
import sys, random, os
from PyQt5.QtWidgets import (QApplication, QLabel, QMenu, QAction, QWidget,
                              QVBoxLayout, QHBoxLayout, QPushButton, QSlider)
from PyQt5.QtCore import Qt, QTimer, QPoint, QPropertyAnimation, QEasingCurve, QRect, pyqtSignal
from PyQt5.QtGui import QPixmap, QPainter, QCursor, QFont, QColor, QPen, QBrush
from PIL import Image
import numpy as np

# ===========================
# STEP 1: Remove background
# ===========================
def remove_bg_pil(input_path, output_path):
    """Remove background using edge-aware flood fill from corners"""
    img = Image.open(input_path).convert("RGBA")
    w, h = img.size
    pixels = np.array(img, dtype=np.uint8)

    # Determine dominant background color from corners
    corners = np.concatenate([
        pixels[0:5, 0:5].reshape(-1, 4),
        pixels[0:5, -5:].reshape(-1, 4),
        pixels[-5:, 0:5].reshape(-1, 4),
        pixels[-5:, -5:].reshape(-1, 4)
    ], axis=0)

    bg_r = int(np.median(corners[:, 0]))
    bg_g = int(np.median(corners[:, 1]))
    bg_b = int(np.median(corners[:, 2]))

    threshold = 60  # color distance threshold
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[y, x]
            dist = abs(int(r)-bg_r) + abs(int(g)-bg_g) + abs(int(b)-bg_b)
            # Also check distance to pixel edges - edges are more likely foreground
            edge_factor = min(x, w-x, y, h-y) / min(w, h) * 2  # 0~1, center=1
            adjusted_threshold = threshold * (0.5 + edge_factor * 0.5)

            if dist < adjusted_threshold and a > 200:
                # Also check if neighbors near edges also match bg
                # Near corners: stricter
                if edge_factor > 0.3 or dist < threshold * 0.6:
                    pixels[y, x, 3] = 0  # make transparent

    # Smooth alpha channel edges
    from PIL import ImageFilter
    alpha = Image.fromarray(pixels[:,:,3], mode='L')
    alpha = alpha.filter(ImageFilter.GaussianBlur(radius=1))
    pixels[:,:,3] = np.array(alpha)

    result = Image.fromarray(pixels, mode='RGBA')
    result.save(output_path)
    return output_path

# ===========================
# STEP 2: Speech Bubble
# ===========================
class SpeechBubble(QWidget):
    clicked = pyqtSignal()

    def __init__(self, parent=None):
        super().__init__(parent)
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint |
                           Qt.Tool | Qt.SubWindow)
        self.setAttribute(Qt.WA_TranslucentBackground, True)
        self.setAttribute(Qt.WA_TransparentForMouseEvents, False)
        self.text = ""
        self.bubble_w = 200
        self.bubble_h = 55
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.hide)
        self.timer.setSingleShot(True)

    def show_text(self, text, pos):
        self.text = text
        # Estimate width
        char_w = 14
        w = max(100, min(280, len(text) * char_w + 40))
        self.bubble_w = w
        self.setGeometry(pos.x() - w//2 + 50, pos.y() - 80, w + 20, 90)
        self.show()
        self.raise_()
        self.timer.start(3000)

    def paintEvent(self, event):
        painter = QPainter(self)
        painter.setRenderHint(QPainter.Antialiasing)

        w, h = self.bubble_w, self.bubble_h
        x, y = 10, 5

        # Bubble shadow
        painter.setPen(Qt.NoPen)
        painter.setBrush(QColor(0, 0, 0, 50))
        painter.drawRoundedRect(x+3, y+3, w, h, 18, 18)

        # Bubble body
        painter.setBrush(QColor(255, 255, 255, 240))
        painter.setPen(QPen(QColor(255, 107, 157, 200), 2))
        painter.drawRoundedRect(x, y, w, h, 18, 18)
        # Bottom triangle
        tri_x = self.bubble_w // 2 + 10
        tri_y = y + h
        painter.setPen(Qt.NoPen)
        painter.setBrush(QColor(255, 255, 255, 240))
        triangle = [QPoint(tri_x, tri_y), QPoint(tri_x + 12, tri_y - 14), QPoint(tri_x - 12, tri_y - 14)]
        painter.drawPolygon(*triangle)

        # Text
        painter.setPen(QColor(80, 40, 50))
        font = QFont("Microsoft YaHei", 10)
        font.setBold(True)
        painter.setFont(font)
        text_rect = QRect(x + 12, y + 6, w - 24, h - 12)
        painter.drawText(text_rect, Qt.AlignCenter | Qt.TextWordWrap, self.text)

    def mousePressEvent(self, event):
        self.clicked.emit()
        self.hide()

# ===========================
# STEP 3: Main Desktop Pet
# ===========================
class DesktopPet(QWidget):
    PHRASES = [
        "别摸头啦，发型都乱了～",
        "好无聊呀，陪我聊聊天嘛 💕",
        "今天天气真好，想出去散步！",
        "你工作累不累呀？休息一下～",
        "亲亲抱抱举高高！",
        "不许偷懒，快继续工作！",
        "我饿啦，喂我吃点东西！",
        "你是最棒的！加油加油！",
        "嘿嘿，挠到痒痒肉了～",
        "今天想我了吗？",
        "过来摸摸头呀！",
        "我跳！我跳！我跳跳跳！",
        "最喜欢你了！",
        "咕噜咕噜……肚子在叫",
    ]

    def __init__(self, image_path):
        super().__init__()
        self.image_path = image_path
        self.original_pixmap = QPixmap(image_path)
        self.base_pixmap = self.original_pixmap
        self.scale_factor = 0.55
        self.is_always_on_top = True
        self.drag_pos = None
        self.is_animating = False
        self.follow_mouse = False
        self.follow_timer = None
        self.walk_timer = None
        self.walk_dir = 1
        self.bubble = SpeechBubble(self)
        self.bubble.clicked.connect(self.on_bubble_clicked)

        self.init_ui()
        self.apply_scale()

    def init_ui(self):
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.SubWindow)
        self.setAttribute(Qt.WA_TranslucentBackground, True)
        self.setAttribute(Qt.WA_NoSystemBackground, True)
        self.setAttribute(Qt.WA_ShowWithoutActivating, True)

        self.label = QLabel(self)
        self.label.setAlignment(Qt.AlignCenter)
        self.label.setStyleSheet("background: transparent;")

        layout = QVBoxLayout(self)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.addWidget(self.label)

        # Context menu
        self.setContextMenuPolicy(Qt.CustomContextMenu)
        self.customContextMenuRequested.connect(self.show_context_menu)

        # Position at bottom-right of screen
        screen = QApplication.primaryScreen().availableGeometry()
        self.move(screen.width() - 300, screen.height() - 350)
        self.setMinimumSize(60, 60)

        # Random phrase timer
        self.phrase_timer = QTimer(self)
        self.phrase_timer.timeout.connect(self.random_phrase)
        self.phrase_timer.start(30000)

        self.show()

    def apply_scale(self):
        pw = int(self.base_pixmap.width() * self.scale_factor)
        ph = int(self.base_pixmap.height() * self.scale_factor)
        scaled = self.base_pixmap.scaled(pw, ph, Qt.KeepAspectRatio, Qt.SmoothTransformation)
        self.label.setPixmap(scaled)
        self.resize(pw + 10, ph + 10)

    def mousePressEvent(self, event):
        if event.button() == Qt.LeftButton:
            self.drag_pos = event.globalPos() - self.frameGeometry().topLeft()
            self.show_phrase()

    def mouseMoveEvent(self, event):
        if event.buttons() == Qt.LeftButton and self.drag_pos:
            # Add slight physics drag feel
            target = event.globalPos() - self.drag_pos
            current = self.frameGeometry().topLeft()
            # Smooth follow
            dx = (target.x() - current.x()) * 0.85
            dy = (target.y() - current.y()) * 0.85
            self.move(int(current.x() + dx), int(current.y() + dy))
            self.drag_pos = event.globalPos() - self.frameGeometry().topLeft()

    def mouseReleaseEvent(self, event):
        if event.button() == Qt.LeftButton:
            self.drag_pos = None

    def wheelEvent(self, event):
        delta = event.angleDelta().y() / 120
        self.scale_factor = max(0.3, min(3.0, self.scale_factor + delta * 0.1))
        self.apply_scale()

    def show_phrase(self):
        gpos = self.mapToGlobal(QPoint(0, 0))
        text = random.choice(self.PHRASES)
        self.bubble.show_text(text, gpos)

    def random_phrase(self):
        if random.random() < 0.3:
            gpos = self.mapToGlobal(QPoint(0, 0))
            text = random.choice(self.PHRASES)
            self.bubble.show_text(text, gpos)

    def on_bubble_clicked(self):
        self.show_phrase()

    # ===== Animations =====
    def anim_jump(self):
        if self.is_animating: return
        self.is_animating = True
        orig = self.pos()
        jump_up = lambda: self.move(orig.x(), orig.y() - 80)
        jump_dn = lambda: self.move(orig)
        # up
        self.anim = QPropertyAnimation(self, b"pos")
        self.anim.setDuration(200)
        self.anim.setStartValue(orig)
        self.anim.setEndValue(QPoint(orig.x(), orig.y() - 80))
        self.anim.setEasingCurve(QEasingCurve.OutQuad)
        # down
        self.anim2 = QPropertyAnimation(self, b"pos")
        self.anim2.setDuration(300)
        self.anim2.setStartValue(QPoint(orig.x(), orig.y() - 80))
        self.anim2.setEndValue(orig)
        self.anim2.setEasingCurve(QEasingCurve.OutBounce)
        self.anim.finished.connect(self.anim2.start)
        self.anim2.finished.connect(lambda: setattr(self, 'is_animating', False))
        self.anim.start()

    def anim_squish(self):
        if self.is_animating: return
        self.is_animating = True
        pw = self.width()
        ph = self.height()

        # Squish: compress vertically
        anim = QPropertyAnimation(self, b"geometry")
        anim.setDuration(150)
        r = self.geometry()
        anim.setStartValue(r)
        mid = QRect(r.x(), r.y() + int(ph*0.2), pw, int(ph*0.6))
        anim.setEndValue(mid)
        anim.setEasingCurve(QEasingCurve.InQuad)

        # Bounce back
        anim2 = QPropertyAnimation(self, b"geometry")
        anim2.setDuration(400)
        anim2.setStartValue(mid)
        anim2.setEndValue(r)
        anim2.setEasingCurve(QEasingCurve.OutElastic)

        anim.finished.connect(anim2.start)
        anim2.finished.connect(lambda: setattr(self, 'is_animating', False))
        anim.start()

    def anim_shake(self):
        if self.is_animating: return
        self.is_animating = True
        orig = self.pos()
        shake_seq = [
            (orig.x()+12, orig.y()), (orig.x()-12, orig.y()),
            (orig.x()+8, orig.y()), (orig.x()-8, orig.y()),
            (orig.x()+4, orig.y()), (orig.x()-4, orig.y()),
            (orig.x()+2, orig.y()), (orig.x()-2, orig.y()),
        ]
        current = [0]
        def do_step():
            if current[0] < len(shake_seq):
                self.move(*shake_seq[current[0]])
                current[0] += 1
                QTimer.singleShot(40, do_step)
            else:
                self.move(orig)
                self.is_animating = False
        do_step()

    # ===== Follow mouse =====
    def toggle_follow_mouse(self):
        self.follow_mouse = not self.follow_mouse
        if self.follow_mouse:
            self.follow_timer = QTimer(self)
            self.follow_timer.timeout.connect(self._follow_cursor)
            self.follow_timer.start(30)
        else:
            if self.follow_timer:
                self.follow_timer.stop()
                self.follow_timer = None

    def _follow_cursor(self):
        target = QCursor.pos()
        current = self.frameGeometry().center()
        dx = (target.x() - current.x()) * 0.1
        dy = (target.y() - current.y()) * 0.1
        self.move(int(self.x() + dx), int(self.y() + dy))

    # ===== Walk =====
    def toggle_walk(self):
        if self.walk_timer:
            self.walk_timer.stop()
            self.walk_timer = None
        else:
            self.walk_timer = QTimer(self)
            self.walk_timer.timeout.connect(self._walk_step)
            self.walk_timer.start(50)

    def _walk_step(self):
        screen = QApplication.primaryScreen().availableGeometry()
        x = self.x() + self.walk_dir * 3
        if x <= screen.left() or x + self.width() >= screen.right():
            self.walk_dir *= -1
        self.move(max(screen.left(), min(x, screen.right() - self.width())), self.y())

    # ===== Sleep =====
    def toggle_sleep(self):
        # Simulate sleep by making smaller + semi-transparent
        if self.scale_factor > 0.5:
            self.scale_factor = 0.5
            self.setWindowOpacity(0.6)
        else:
            self.scale_factor = 0.55
            self.setWindowOpacity(1.0)
        self.apply_scale()

    # ===== Context Menu =====
    def show_context_menu(self, pos):
        menu = QMenu(self)
        menu.setStyleSheet("""
            QMenu { background: rgba(255,255,255,0.95); border: 2px solid #ff6b9d; border-radius: 12px; padding: 6px; }
            QMenu::item { padding: 8px 30px; border-radius: 8px; font-size: 13px; }
            QMenu::item:selected { background: rgba(255,107,157,0.2); color: #d04070; }
        """)

        actions = [
            ("💬 陪我聊聊天", self.show_phrase),
            ("🤚 摸摸头", self.anim_squish),
            ("🍪 喂吃的", self.anim_jump),
            ("🚶 让她走路", self.toggle_walk),
            ("😴 让她睡觉", self.toggle_sleep),
            ("🖱️ 跟随鼠标", self.toggle_follow_mouse),
            ("🔍 大一些", lambda: self.change_size(0.15)),
            ("🔎 小一些", lambda: self.change_size(-0.15)),
            ("📌 置顶: " + ("开" if self.is_always_on_top else "关"), self.toggle_top),
            ("❌ 退出程序", self.close),
        ]

        for text, callback in actions:
            act = QAction(text, menu)
            act.triggered.connect(callback)
            menu.addAction(act)

        menu.exec_(self.mapToGlobal(pos))

    def change_size(self, delta):
        self.scale_factor = max(0.3, min(3.0, self.scale_factor + delta))
        self.apply_scale()

    def toggle_top(self):
        self.is_always_on_top = not self.is_always_on_top
        flags = self.windowFlags()
        if self.is_always_on_top:
            flags |= Qt.WindowStaysOnTopHint
        else:
            flags &= ~Qt.WindowStaysOnTopHint
        self.setWindowFlags(flags)
        self.show()


# ===========================
# Main
# ===========================
def main():
    # Process image
    input_img = r"C:\Users\86131\Desktop\couple_space\生成卡通桌面宠物素材图.png"
    output_img = r"C:\Users\86131\Desktop\couple_space\pet_nobg.png"

    if not os.path.exists(output_img):
        print("Removing background...")
        remove_bg_pil(input_img, output_img)
        print("Background removed!")

    app = QApplication(sys.argv)
    app.setQuitOnLastWindowClosed(False)

    pet = DesktopPet(output_img)

    sys.exit(app.exec_())


if __name__ == '__main__':
    main()
