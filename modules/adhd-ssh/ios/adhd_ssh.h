#pragma once
// Implemented in ../rust/src/lib.rs.
char *adhd_ssh_run(const char *input);
char *adhd_git_run(const char *base, const char *input);
void adhd_ssh_free(char *reply);
