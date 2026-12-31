from taketurn_host import *

HEAR = 21


def gap(a, b):
    return abs(a.x - b.x)


def coming(s, *looks):
    return [b for b in s.birds if b.hitsIn > 0 and b.look in looks]


def food_at(s, x):
    near = [f for f in s.patches if abs(f.x - x) < 8 and f.food > 2]
    near.sort(key=lambda f: -f.rate)
    return sum(min(f.food, 22) * f.rate for f in near[:3])


def left_here(s):
    return sum(f.food for f in s.patches if abs(f.x - s.you.x) < 8)


def hole_run(s, x):
    return min(abs(h.x - x) for h in s.holes)


def best_post(s):
    posts = [p for p in s.posts if all(3 < gap(g, p) < HEAR for g in s.guards)]
    def worth(p):
        rival = 40 if s.rivals and gap(s.rivals, p) < 10 else 0
        return food_at(s, p.x) - hole_run(s, p.x) * 1.6 + p.high * 6 - gap(p, s.you) * 0.5 - rival
    return max(posts, key=worth, default=None)


def quiet(s, seconds):
    return not any(b.hitsIn < seconds for b in coming(s, "speck", "eagle"))


def guarded(s):
    return any(gap(g, s.you) < 3 for g in s.guards)


def whistle_does(s):
    if s.you.doing not in ("watch", "go") or s.you.mouthFull:
        return
    need = s.farRun + 0.45
    if any(b.hitsIn < need + 1.2 for b in coming(s, "eagle")):
        return do.whistle()
    if need > s.clearAt and any(b.hitsIn < need + 0.25 for b in coming(s, "speck")):
        return do.whistle()


@rule("Whistle in time for the farthest one", late=0.5)
def whistle(s):
    if s.day != 1:
        return whistle_does(s)


@rule("New today: whistle", late=1.0)
def whistle_new(s):
    if s.day == 1:
        return whistle_does(s)


def dusty_does(s):
    outside = s.dust and any(not s.dust["from"] < g.x < s.dust.to for g in s.guards)
    if s.blind and not outside and s.you.doing in ("watch", "go"):
        return do.whistle()


@rule("Dust! Hide unless a youngster sees", late=0.5)
def dusty(s):
    if s.day != 8:
        return dusty_does(s)


@rule("New today: dusty", late=1.0)
def dusty_new(s):
    if s.day == 8:
        return dusty_does(s)


def up_does(s):
    if s.you.doing != "down" or s.you.mouthFull or s.blind:
        return
    if not any(b.look == "eagle" for b in s.birds) and not any(b.hitsIn < 4.5 for b in coming(s, "speck")):
        return do.clear()


@rule("Sky is clear, call them up", late=0.5)
def up(s):
    if s.day != 1:
        return up_does(s)


@rule("New today: up", late=1.0)
def up_new(s):
    if s.day == 1:
        return up_does(s)


def together_does(s):
    if s.trouble is None or s.together or s.you.mouthFull or s.you.doing not in ("watch", "go"):
        return
    if s.day == 9 and abs(s.trouble - s.you.x) > 13 and s.you.doing != "watch":
        return
    enough = s.rivals.many if s.rivals else 3
    if s.day >= 4 and s.canGather >= enough and quiet(s, s.farRun + 2.6):
        return do.gather()


@rule("Stand together, we are enough", late=0.5)
def together(s):
    if s.day != 4:
        return together_does(s)


@rule("New today: together", late=1.0)
def together_new(s):
    if s.day == 4:
        return together_does(s)


def post_does(s):
    if s.you.doing != "watch" or not s.nextGuard or s.rivals or guarded(s):
        return
    if (s.day == 9 and s.you.x > 40) or (s.day < 9 and not s.guards and left_here(s) > 24):
        return do.guard()


@rule("Tikk, you watch this ground", late=0.5, every=3)
def post(s):
    if s.day != 6:
        return post_does(s)


@rule("New today: post", late=1.0, every=3)
def post_new(s):
    if s.day == 6:
        return post_does(s)


def dig_here_does(s):
    if s.canDig and s.day < 9 and s.sun > 22 and hole_run(s, s.you.x) > 9 and left_here(s) > 24:
        return do.dig()


@rule("Far from home? Dig a hole here", late=0.5)
def dig_here(s):
    if s.day != 3:
        return dig_here_does(s)


@rule("New today: dig here", late=1.0)
def dig_here_new(s):
    if s.day == 3:
        return dig_here_does(s)


def walk_does(s):
    if s.day == 9 or s.day == 1 or s.you.doing not in ("watch", "go"):
        return
    if s.you.doing == "watch" and (s.together or not quiet(s, 6) or (left_here(s) > 6 and not guarded(s) and s.you.post != 0)):
        return do.move(0)
    to = best_post(s)
    if to:
        return do.move(0 if gap(to, s.you) < 4 else to.x - s.you.x)


@rule("Bring them to the best food left", late=0.5)
def walk(s):
    if s.day != 2:
        return walk_does(s)


@rule("New today: walk", late=1.0)
def walk_new(s):
    if s.day == 2:
        return walk_does(s)


def trek_does(s):
    if s.day != 9 or s.you.doing not in ("watch", "go") or s.you.post == 7:
        return
    ahead = [p for p in s.posts if p.x > s.you.x + 1.5]
    if not ahead:
        return
    if s.you.doing == "watch":
        behind = any(c.x < s.you.x - 7 and c.doing != "watch" for c in s.cats)
        leg = (ahead[0].x - s.you.x) / 4 + 3
        if behind or s.together or not quiet(s, leg) or still_for(s.you) < 1:
            return do.move(0)
        return do.move(1)
    if s.together and any(gap(k, s.you) < 13 for k in s.snakes):
        return do.move(0)
    if s.moving == 0 and any(gap(p, s.you) < 4 for p in s.posts):
        return do.move(0)
    return do.move(1 if ahead[0].x - s.you.x > 3 else 0)


@rule("Next post, and wait for slow Oma", late=0.5)
def trek(s):
    if s.day != 9:
        return trek_does(s)


@rule("New today: trek", late=1.0)
def trek_new(s):
    if s.day == 9:
        return trek_does(s)
