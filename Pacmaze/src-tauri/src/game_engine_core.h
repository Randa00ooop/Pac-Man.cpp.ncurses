#ifndef GAME_ENGINE_CORE_H
#define GAME_ENGINE_CORE_H

#ifdef __cplusplus
extern "C" {
#endif

double calculate_pacman_speed_cpp(int level, bool speed_active);
double calculate_ghost_speed_cpp(int level, bool is_scared, bool is_house);
int calculate_score_bonus_cpp(int level, const char* score_type);
void get_jungle_title_cpp(char* buffer, int max_len);

#ifdef __cplusplus
}
#endif

#endif
