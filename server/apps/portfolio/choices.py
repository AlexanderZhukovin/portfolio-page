from django.db import models


class Color(models.TextChoices):
    GRAY = "gray", "Gray"
    BLUE = "blue", "Blue"
    TEAL = "teal", "Teal"
    GREEN = "green", "Green"
    AMBER = "amber", "Amber"
    ORANGE = "orange", "Orange"
    RED = "red", "Red"
    PURPLE = "purple", "Purple"
    PINK = "pink", "Pink"
