
import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL } from '../config/config.js';

export const options = {
    vus: 1,
    iterations: 1,
};

export default function () {

    const endpoints = [
        '/api/product',
        '/api/category',
        '/api/brand',
        '/api/product-variant',
    ];

    for (const endpoint of endpoints) {

        const response = http.get(`${BASE_URL}${endpoint}`);

        console.log(`${endpoint} -> Estado: ${response.status}`);

        check(response, {
            [`${endpoint} responde correctamente`]: (r) => r.status === 200,
        });

        sleep(1);
    }
}
