import sys
import math

def hw(n):
    return bin(n).count('1')

class SBoxAnalyzer:
    def __init__(self, sbox):
        self.sbox = sbox
        self.size = len(sbox)
        self.m = int(math.log2(self.size))
        if 2**self.m != self.size:
            raise ValueError("S-Box size must be a power of 2")
        self.n = self.m # assuming square S-boxes

    def generate_ddt(self):
        ddt = [[0] * self.size for _ in range(self.size)]
        for dx in range(self.size):
            sbox_dx = [self.sbox[x ^ dx] for x in range(self.size)]
            for x in range(self.size):
                dy = self.sbox[x] ^ sbox_dx[x]
                ddt[dx][dy] += 1
        return ddt

    def generate_lat(self):
        lat = [[0] * self.size for _ in range(self.size)]
        # Precompute dot table
        dot_table = [[hw(a & b) % 2 for b in range(self.size)] for a in range(self.size)]
        sbox_mapped = [self.sbox[x] for x in range(self.size)]

        for a in range(self.size):
            dot_a = dot_table[a]
            for b in range(self.size):
                dot_b = dot_table[b]
                matches = sum(1 for x in range(self.size) if dot_a[x] == dot_b[sbox_mapped[x]])
                lat[a][b] = matches - (self.size // 2)
        return lat

    def generate_bct(self):
        if len(set(self.sbox)) != self.size:
            return None # Not invertible
        bct = [[0] * self.size for _ in range(self.size)]
        inv_sbox = [0] * self.size
        for x, y in enumerate(self.sbox):
            inv_sbox[y] = x
            
        for dp in range(self.size):
            for dq in range(self.size):
                count = 0
                for x in range(self.size):
                    y1 = self.sbox[x] ^ dq
                    y2 = self.sbox[x ^ dp] ^ dq
                    if inv_sbox[y1] ^ inv_sbox[y2] == dp:
                        count += 1
                bct[dp][dq] = count
        return bct

    def generate_act(self):
        act = [[0] * self.size for _ in range(self.size)]
        dot_table = [[hw(a & b) % 2 for b in range(self.size)] for a in range(self.size)]
        for a in range(self.size):
            for b in range(self.size):
                s = 0
                dot_b = dot_table[b]
                for x in range(self.size):
                    s += 1 if (dot_b[self.sbox[x]] ^ dot_b[self.sbox[x ^ a]]) == 0 else -1
                act[a][b] = s
        return act

    def differential_uniformity(self):
        ddt = self.generate_ddt()
        return max(max(row) for row in ddt[1:])

    def nonlinearity(self):
        lat = self.generate_lat()
        max_bias = max(max(abs(x) for x in row) for row in lat[1:])
        return (self.size // 2) - max_bias

    def is_apn(self):
        return self.differential_uniformity() == 2

    def fixed_points(self):
        return [x for x in range(self.size) if self.sbox[x] == x]

    def is_involution(self):
        return all(self.sbox[self.sbox[x]] == x for x in range(self.size))

    def analyze_all(self):
        ddt = self.generate_ddt()
        lat = self.generate_lat()
        bct = self.generate_bct()
        act = self.generate_act()
        
        diff_uni = max(max(row) for row in ddt[1:])
        max_bias = max(max(abs(x) for x in row) for row in lat[1:])
        nl = (self.size // 2) - max_bias
        
        # Branch numbers
        diff_branch = min((hw(dx) + hw(dy) for dx in range(1, self.size) for dy in range(1, self.size) if ddt[dx][dy] > 0), default=0)
        lin_branch = min((hw(a) + hw(b) for a in range(1, self.size) for b in range(1, self.size) if lat[a][b] != 0), default=0)

        boom_uni = max(max(row[1:]) for row in bct[1:]) if bct else None

        return {
            "size": f"{self.m}x{self.n}",
            "is_permutation": len(set(self.sbox)) == self.size,
            "differential_uniformity": diff_uni,
            "nonlinearity": nl,
            "is_apn": diff_uni == 2,
            "is_almost_bent": nl == (2**(self.m - 1) - 2**((self.m - 1) // 2)),
            "is_bent": nl == (2**(self.m - 1) - 2**(self.m // 2 - 1)) if self.m % 2 == 0 else False,
            "fixed_points": self.fixed_points(),
            "is_involution": self.is_involution(),
            "differential_branch_number": diff_branch,
            "linear_branch_number": lin_branch,
            "boomerang_uniformity": boom_uni,
            "ddt_summary": f"Max delta: {diff_uni}",
            "lat_summary": f"Max bias: {max_bias}",
            "bct_summary": f"Max boomerang delta: {boom_uni}" if boom_uni else "N/A"
        }
