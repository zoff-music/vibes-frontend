# dmgbuild settings for the Zoff drag-to-Applications disk image.
# Usage: dmgbuild -s settings.py -D app=/path/Zoff.app -D assets=<this dir> "Zoff" Zoff.dmg
import os.path

application = defines["app"]  # noqa: F821 (provided by dmgbuild)
here = defines["assets"]  # noqa: F821

format = "UDZO"
filesystem = "APFS"
files = [application]
symlinks = {"Applications": "/Applications"}
icon = os.path.join(application, "Contents/Resources/icon.icns")
hide_extension = [os.path.basename(application)]

# Window: 660x400 content matching background.png (+ background@2x.png).
background = os.path.join(here, "background.png")
window_rect = ((200, 160), (660, 422))
show_status_bar = False
show_tab_view = False
show_toolbar = False
show_pathbar = False
show_sidebar = False
default_view = "icon-view"
icon_size = 112
text_size = 13
arrange_by = None
icon_locations = {
    os.path.basename(application): (165, 214),
    "Applications": (495, 214),
}
