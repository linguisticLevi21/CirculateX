#include <bits/stdc++.h>
using namespace std;

int main() {

    int t;
    if (cin >> t) {
        while (t--) {
            int n;
            cin >> n;
            vector<long long> a(n + 2), b(n + 2);
            for (int i = 1; i <= n; i++) cin >> a[i];
            for (int i = 1; i <= n; i++) cin >> b[i];

            auto w = [&](long long x, long long y) -> long long {
                return x == y ? 2 : 1;
            };

            vector<long long> T(n + 2, 0);
            T[n] = w(a[n], b[n]);
            for (int k = n - 1; k >= 1; k--)
                T[k] = T[k + 1] + w(a[k], b[k + 1]) + w(b[k], a[k + 1]);

            long long ans = 0;
            long long P = 0;
            for (int k = 1; k <= n; k++) {
                if (k > 1)
                    P += w(a[k - 1], b[k - 1]) + w(b[k - 1], a[k]);
                ans = max(ans, P + T[k]);
            }
            cout << ans << "\n";
        }
    }
    return 0;
}