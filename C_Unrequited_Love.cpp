#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    scanf("%d", &t);
    const int OFF = 30000;
    static long long cnt[60005];
    while (t--) {
        int n;
        scanf("%d", &n);
        vector<int> a(n);
        for (auto &x : a) scanf("%d", &x);
        int m = n - 4;         
        vector<int> v(m);
        for (int i = 0; i < m; i++)
            v[i] = a[i] + a[i + 2] - a[i + 4];

        long long ans = 0;
        for (int i = 0; i < m; i++) {
            ans += cnt[v[i] + OFF];    
            cnt[v[i] + OFF]++;
        }
        for (int i = 0; i < m; i++) cnt[v[i] + OFF] = 0;

        for (int i = 0; i + 2 < m; i++) if (v[i] == v[i + 2]) ans--;
        for (int i = 0; i + 4 < m; i++) if (v[i] == v[i + 4]) ans--;

        printf("%lld\n", ans);
    }
}