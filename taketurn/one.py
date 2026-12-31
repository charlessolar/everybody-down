from taketurn_host import *

@rule("Eagle! Whistle them down")
def eagle(s):
    if s.you.doing in ("watch", "go") and any(b.look == "eagle" and b.hitsIn > 0 for b in s.birds):
        return do.whistle()
