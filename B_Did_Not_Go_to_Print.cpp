#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    cin >> t;

    while(t--) {
        int n;
        string s;
        cin >> n >> s;

        stack<int> st;
        vector<bool> printed(n + 1, false);

        for(int i = 0; i < n; i++) {

            if(s[i] == '1') {
                // Store document i+1
                st.push(i + 1);
            }

            else if(s[i] == '2') {

                if(!st.empty()) {
                    // Print topmost document and remove it
                    printed[st.top()] = true;
                    st.pop();
                }
                else {
                    // Memory empty -> print current document
                    printed[i + 1] = true;
                }
            }

            else if(s[i] == '3') {
                // Quick print current document
                printed[i + 1] = true;
            }
        }

        vector<int> ans;

        for(int i = 1; i <= n; i++) {
            if(!printed[i]) {
                ans.push_back(i);
            }
        }

        cout << ans.size() << '\n';

        for(int x : ans) {
            cout << x << ' ';
        }

        cout << '\n';
    }
}