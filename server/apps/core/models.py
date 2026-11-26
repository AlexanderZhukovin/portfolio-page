from django.db import models
from solo.models import SingletonModel


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class SiteSettings(TimeStampedModel, SingletonModel):
    SITE_SETTINGS_NAME_MAX_LENGTH = 100
    SITE_SETTINGS_URL_MAX_LENGTH = 500

    name = models.CharField(max_length=SITE_SETTINGS_NAME_MAX_LENGTH)
    about = models.TextField()
    email = models.EmailField()
    github_url = models.URLField(max_length=SITE_SETTINGS_URL_MAX_LENGTH)
    linkedin_url = models.URLField(max_length=SITE_SETTINGS_URL_MAX_LENGTH)
