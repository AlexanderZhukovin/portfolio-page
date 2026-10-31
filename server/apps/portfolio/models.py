from django.db import models

from server.apps.core.models import TimeStampedModel


class Project(TimeStampedModel):
    PROJECT_NAME_MAX_LENGHT = 100

    name = models.CharField(max_length=PROJECT_NAME_MAX_LENGHT)
    repo_link = models.URLField(blank=True, null=True)
    description = models.TextField()

    def __str__(self):
        return f"Project {self.name}"
