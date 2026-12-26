"""The default release browser stays Chromium. Firefox is an explicit additional check."""
import os
def launch216(pw, **kwargs):
    kind=os.environ.get('PCP_LEGACY_BROWSER','chromium')
    if kind=='firefox':
        return pw.firefox.launch()
    if kind!='chromium':
        raise ValueError('Unknown browser '+kind)
    return pw.chromium.launch(**kwargs)
