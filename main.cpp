#include <iostream>
#include <iomanip>
#include <string>
#include <vector>
#include <limits>

struct Product {
    std::string name;
    int buyPrice;
    int sellPrice;
    int stock;
};

int main() {
    int wallet = 1000, totalSales = 0, level = 1;
    std::vector<Product> products = {
        {"Rice", 42, 60, 4}, {"Sugar", 30, 45, 3},
        {"Cooking oil", 105, 150, 2}, {"Atta", 27, 40, 3},
        {"Tea", 70, 100, 2}, {"Snacks", 8, 12, 5}
    };

    while (true) {
        std::cout << "\n=== KIRANA SHOP ECONOMY ===\n"
                  << "Wallet: Rs." << wallet << " | Sales: Rs." << totalSales
                  << " | Shop level: " << level << "\n"
                  << "1. View stock  2. Buy stock  3. Sell item\n"
                  << "4. Renovate shop  5. Exit\nChoose: ";
        int choice;
        if (!(std::cin >> choice)) break;

        if (choice == 1) {
            for (std::size_t i = 0; i < products.size(); ++i)
                std::cout << i + 1 << ". " << products[i].name
                          << " | stock " << products[i].stock
                          << " | buy Rs." << products[i].buyPrice
                          << " | sell Rs." << products[i].sellPrice << '\n';
        } else if (choice == 2 || choice == 3) {
            for (std::size_t i = 0; i < products.size(); ++i)
                std::cout << i + 1 << ". " << products[i].name
                          << " (stock " << products[i].stock << ")\n";
            std::cout << "Product number: ";
            int number; std::cin >> number;
            if (number < 1 || number > static_cast<int>(products.size())) {
                std::cout << "Invalid product number.\n"; continue;
            }
            Product& p = products[number - 1];
            if (choice == 2) {
                if (wallet < p.buyPrice) std::cout << "Not enough virtual coins.\n";
                else { wallet -= p.buyPrice; ++p.stock; std::cout << "Stock purchased.\n"; }
            } else {
                if (p.stock <= 0) std::cout << "Out of stock.\n";
                else { --p.stock; wallet += p.sellPrice; totalSales += p.sellPrice; std::cout << "Item sold.\n"; }
            }
        } else if (choice == 4) {
            const int costs[] = {0, 0, 700, 1600, 3200, 6000};
            if (level >= 5) { std::cout << "Maximum level reached.\n"; continue; }
            int cost = costs[level + 1];
            if (wallet < cost) std::cout << "Need Rs." << (cost - wallet) << " more.\n";
            else { wallet -= cost; ++level; std::cout << "Renovation complete! Level " << level << ".\n"; }
        } else if (choice == 5) {
            std::cout << "Thanks for playing!\n"; break;
        } else std::cout << "Choose 1 to 5.\n";
    }
    return 0;
}
