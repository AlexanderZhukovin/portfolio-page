from django.contrib import admin
from solo.admin import SingletonModelAdmin

from server.apps.core.models import SiteSettings


admin.site.register(SiteSettings, SingletonModelAdmin)
