
import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL } from '../config/config.js';

export const options = {

stages: [
    { duration: '30s', target: 100 },
    { duration: '30s', target: 200 },
    { duration: '30s', target: 300 },
    { duration: '30s', target: 400 },
    { duration: '30s', target: 500 },
    { duration: '30s', target: 600 },
    { duration: '30s', target: 0 },
],

    thresholds: {
        http_req_duration: [
            'p(95)<3000',
            'max<3000',
        ],
        http_req_failed: ['rate<0.01'],
        checks: ['rate>0.99'],
    },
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

        check(response, {
            [`${endpoint} responde HTTP 200`]: (r) => r.status === 200,
        });
    }

    sleep(1);
}
