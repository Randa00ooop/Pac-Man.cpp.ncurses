#include "game_engine_core.h"
#include <cstring>
#include <algorithm>

double calculate_pacman_speed_cpp(int level, bool speed_active) {
    // Baseline Pac-Man speed: 2.0 (smooth and fast)
    double base_speed = 2.0;
    
    // Fine-tune slightly based on the level to increase difficulty
    if (level >= 3 && level <= 5) {
        base_speed += 0.10;
    } else if (level >= 6) {
        base_speed += 0.20;
    }
    
    // Speed active boost (+40%)
    if (speed_active) {
        base_speed *= 1.40;
    }
    
    return base_speed;
}

double calculate_ghost_speed_cpp(int level, bool is_scared, bool is_house) {
    if (is_house) {
        return 0.70; // Slower in house
    }
    
    // Level-appropriate speeds
    double base_speed = 1.0;
    if (level >= 3 && level <= 4) {
        base_speed = 1.15;
    } else if (level >= 5 && level <= 6) {
        base_speed = 1.30;
    } else if (level >= 7) {
        base_speed = 1.45;
    }
    
    // Scared / frightened ghosts are slower
    if (is_scared) {
        base_speed *= 0.60;
    }
    
    return base_speed;
}

int calculate_score_bonus_cpp(int level, const char* score_type) {
    if (std::strcmp(score_type, "dot") == 0) {
        return 10;
    } else if (std::strcmp(score_type, "power_pellet") == 0) {
        return 50;
    } else if (std::strcmp(score_type, "ghost_multiplier") == 0) {
        return 200; // base ghost eaten score
    } else if (std::strcmp(score_type, "level_clear") == 0) {
        return level * 500;
    } else if (std::strcmp(score_type, "banana") == 0) {
        return 100;
    } else if (std::strcmp(score_type, "coconut") == 0) {
        return 300;
    } else if (std::strcmp(score_type, "gem") == 0) {
        return 500;
    } else if (std::strcmp(score_type, "heart") == 0) {
        return 1000;
    }
    return 0;
}

void get_jungle_title_cpp(char* buffer, int max_len) {
    const char* title = "PacMaze Jungle Escape: Powered by C++ Native Core Engine";
    std::strncpy(buffer, title, max_len);
    buffer[max_len - 1] = '\0';
}
