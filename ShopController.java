package com.creator.kirana;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/shop")
@CrossOrigin(origins = "*") // Restrict to your real website domain before public deployment.
public class ShopController {
    private final Map<String, ShopState> shops = new ConcurrentHashMap<>();

    @GetMapping("/{playerId}")
    public ShopState getShop(@PathVariable String playerId) {
        return shops.computeIfAbsent(playerId, id -> new ShopState());
    }

    @PostMapping("/{playerId}/renovate")
    public ShopState renovate(@PathVariable String playerId) {
        ShopState state = shops.computeIfAbsent(playerId, id -> new ShopState());
        synchronized (state) {
            int nextLevel = state.level + 1;
            int cost = switch (nextLevel) {
                case 2 -> 700;
                case 3 -> 1600;
                case 4 -> 3200;
                case 5 -> 6000;
                default -> -1;
            };
            if (cost < 0) throw new IllegalStateException("Maximum level reached");
            if (state.wallet < cost) throw new IllegalArgumentException("Not enough virtual coins");
            state.wallet -= cost;
            state.level = nextLevel;
            return state;
        }
    }

    public static class ShopState {
        public int wallet = 1000;
        public int level = 1;
    }
}
