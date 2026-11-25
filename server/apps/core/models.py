from django.db import models
from solo.models import SingletonModel


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class SiteSettings(TimeStampedModel, SingletonModel):
    name = models.CharField(max_length=200)
    about = models.TextField()
    email = models.EmailField()
    github_url = models.URLField()
    linkedin_url = models.URLField()
