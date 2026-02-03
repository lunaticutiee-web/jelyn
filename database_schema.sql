-- Inventory System Database Schema
-- MySQL/MariaDB

CREATE DATABASE IF NOT EXISTS inventory_system;
USE inventory_system;

-- Users table (for authentication)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    id_number VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    INDEX idx_id_number (id_number),
    INDEX idx_deleted_at (deleted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Employees table
CREATE TABLE IF NOT EXISTS employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    id_number VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    INDEX idx_id_number (id_number),
    INDEX idx_deleted_at (deleted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tools table (with expanded fields)
CREATE TABLE IF NOT EXISTS tools (
    id INT AUTO_INCREMENT PRIMARY KEY,
    no VARCHAR(20) DEFAULT NULL,
    registration_id_number VARCHAR(50) DEFAULT NULL,
    area_process VARCHAR(255) DEFAULT NULL,
    equipment_name VARCHAR(255) NOT NULL,
    manufacturer VARCHAR(255) DEFAULT NULL,
    model VARCHAR(255) DEFAULT NULL,
    serial_number VARCHAR(100) DEFAULT NULL,
    calibration_type VARCHAR(100) DEFAULT NULL,
    calibration_range VARCHAR(255) DEFAULT NULL,
    date_of_registration DATE DEFAULT NULL,
    resolution VARCHAR(100) DEFAULT NULL,
    accuracy VARCHAR(100) DEFAULT NULL,
    remarks TEXT DEFAULT NULL,
    calibrate_due DATE DEFAULT NULL,
    tool_number VARCHAR(50) UNIQUE NOT NULL,
    status ENUM('good', 'damage') DEFAULT 'good',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    INDEX idx_tool_number (tool_number),
    INDEX idx_status (status),
    INDEX idx_calibrate_due (calibrate_due),
    INDEX idx_deleted_at (deleted_at),
    FULLTEXT idx_search (equipment_name, manufacturer, model)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Logs table (borrow/return tracking)
CREATE TABLE IF NOT EXISTS logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    action ENUM('borrow', 'return') NOT NULL,
    employee_id INT NOT NULL,
    employee_id_number VARCHAR(50) NOT NULL,
    tool_id INT NOT NULL,
    tool_name VARCHAR(255) NOT NULL,
    tool_number VARCHAR(50) NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    condition VARCHAR(50) DEFAULT NULL,
    verified_by VARCHAR(255) DEFAULT NULL,
    borrow_remarks TEXT DEFAULT NULL,
    return_remarks TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_employee_id (employee_id),
    INDEX idx_tool_id (tool_id),
    INDEX idx_timestamp (timestamp),
    INDEX idx_action (action),
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
    FOREIGN KEY (tool_id) REFERENCES tools(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default admin user (password: admin123)
INSERT INTO users (name, id_number, password) VALUES 
('Admin', 'ADMIN001', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi')
ON DUPLICATE KEY UPDATE name = name;