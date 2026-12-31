# Path of Exile 2 Timeless Jewel calculation

The printed seed, jewel type, jewel revision and socket index determine a 16-bit hidden value. Each base Notable in the jewel's radius uses that value and its own passive ID to roll a replacement.

Both jewels use revision `1` on passive tree `1_0`.

| Jewel | Type | Printed seed | Eligible replacements | Total weight |
|---|---:|---:|---:|---:|
| Heroic Tragedy | 6 | 100 to 8,000 | 37 | 21,250 |
| Undying Hate | 7 | 79 to 30,977 | 29 | 2,900 |

## Calculate the hidden value

Use the socket's zero-based row index in `PassiveJewelSlots`. Count every row in table order, including slots unavailable as ordinary jewel sockets.

Initialize TinyMT32 with five unsigned 32-bit words. The third word is the jewel revision. Keep the final zero.

```text
rng    = TinyMT32([printedSeed, jewelType, 1, socketIndex, 0])
hidden = (rng.next() & 0xFFFF) ^ 0x8000
```

## Roll each Notable

Start a fresh TinyMT32 generator for each original Notable. Use its `PassiveSkillGraphId` from `PassiveSkills`. Discard the first `below(101)` roll even when the jewel guarantees a replacement.

Read `AlternatePassiveSkills` in table order. Keep rows for the jewel type with a positive spawn weight. Roll once for every eligible row, including the first.

```text
rng = TinyMT32([passiveSkillGraphId, hidden, 12345])
discard rng.below(101)
total = 0

for row in eligibleRows:
    total = total + row.spawnWeight
    if rng.below(total) < row.spawnWeight:
        chosen = row

return chosen
```

The last row that passes the roll wins. Multiple Notables can roll the same replacement.

## Worked example

A Heroic Tragedy with seed `6790` sits in socket `21984`. The socket index is `20`.

```text
key          = [6790, 6, 1, 20, 0]
first output = 0xA308C62A
low 16 bits  = 0xC62A
hidden       = 0xC62A ^ 0x8000 = 0x462A = 17962
```

Touch of the Grave has passive ID `7782`, so its key is `[7782, 17962, 12345]`. The discarded roll is `29`.

The running weight reaches `11,000` at Sensible Precautions. Its roll of `345` falls below its weight of `500`. No later row passes, so Sensible Precautions replaces Touch of the Grave.

| Passive ID | Original | Replacement |
|---:|---|---|
| 4810 | Crypt Keeper | Survival Plan |
| 7782 | Touch of the Grave | Sensible Precautions |
| 26563 | Bone Spike | Steel Bastion |
| 33229 | Bone Armour | Spider's Lesson |
| 35564 | Turn the Clock Back | Born of Middengard |
| 55568 | Forthcoming | Firedancer |

## TinyMT32

Both keys contain unsigned 32-bit words. Start with `[0, mat1, mat2, tmat]` and mix the key with standard `init_by_array`. Call `advance()` eight times to warm up the generator. Each call to `next()` advances the state once more before it returns a word.

All state and output arithmetic wraps to 32 bits. Right shifts are logical.

```text
mat1 = 0x8F7011EE
mat2 = 0xFC78FF1F
tmat = 0x3793FDFF

advance():
    x = (s0 & 0x7FFFFFFF) ^ s1 ^ s2
    y = s3 ^ (s3 << 1)
    x = x ^ (x >>> 1) ^ y
    (s0, s1, s2, s3) = (s1, s2, y ^ (x << 10), x)
    if x & 1:
        s1 = s1 ^ mat1
        s2 = s2 ^ mat2

next():
    advance()
    t = s0 + (s2 >>> 8)
    return s3 ^ t ^ (tmat if t & 1 else 0)
```

### Rolls below a limit

`below(n)` uses rejection sampling to draw a uniform integer from `0` through `n - 1`. Compute `limit` in a type that can hold `2^32`. Each rejected word advances the generator and can change later rolls.

```text
below(n):
    limit = 4294967296 - (4294967296 mod n)
    repeat:
        word = next()
    until word < limit
    return word mod n
```

## Item modifiers

The leader determines the Keystone. Neither key includes the leader.

Undying Hate can add stats to conquered passives. Apply any explicit Notable override after rolling the base replacements. Identifying the affected node, calculating Tribute and evaluating damage are separate steps.


## Data

Precomputed Notable replacements for every seed across all 60 jewel sockets on the 1.0 tree.

- [Heroic Tragedy (7,901 seeds)](data/predictions/heroic-tragedy.zip)
- [Undying Hate (30,899 seeds)](data/predictions/undying-hate.zip)

2,328,000 seed/socket combinations in total. Keystone and jewel-specific modifiers are not included.

## License and credit

You can use, modify and redistribute this work for free, including in commercial and closed-source projects. Keep the [license and copyright notice](LICENSE) with copies or substantial portions of the work.

If you share a project that uses this work, including a hosted website or API, **visibly credit FrZRyZe and link to this repository**. Put the credit somewhere users can easily find it, such as your Credits or About page, README or documentation. You can copy this Markdown directly.

```markdown
Timeless Jewel calculations by [FrZRyZe](https://github.com/FrZRyZe/poe2-timeless-jewels).
```

The [Timeless Jewel Attribution License](LICENSE) covers FrZRyZe's original contributions. Third-party material, including Grinding Gear Games' game content, remains subject to its owners' rights and terms.
