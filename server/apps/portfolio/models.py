from django.db import models

from server.apps.core.models import TimeStampedModel
from server.apps.portfolio.choices import Color


class Tag(TimeStampedModel):
    TAG_NAME_MAX_LENGTH = 40

    COLOR_HEX = {
        Color.GRAY: "#6B6B73",
        Color.BLUE: "#2B3FD6",
        Color.TEAL: "#0F766E",
        Color.GREEN: "#3F7D20",
        Color.AMBER: "#B7791F",
        Color.ORANGE: "#C2410C",
        Color.RED: "#B42318",
        Color.PURPLE: "#6D28D9",
        Color.PINK: "#BE185D",
    }

    name = models.CharField(max_length=TAG_NAME_MAX_LENGTH, unique=True)
    color = models.CharField(max_length=10, choices=Color.choices, default=Color.GRAY)

    class Meta:
        ordering = ("name",)

    def __str__(self):
        return self.name


class Project(TimeStampedModel):
    PROJECT_NAME_MAX_LENGHT = 100
    PROJECT_REPO_LINK_MAX_LENGTH = 500

    name = models.CharField(max_length=PROJECT_NAME_MAX_LENGHT)
    tags = models.ManyToManyField(Tag, blank=True, related_name="projects")
    repo_link = models.URLField(max_length=PROJECT_REPO_LINK_MAX_LENGTH)
    description = models.TextField()

    def __str__(self):
        return f"Project {self.name}"
