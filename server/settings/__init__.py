from split_settings.tools import optional, include

include(
    'components/base.py',
    'components/static_and_media.py',
    optional('environments/local.py')
)
