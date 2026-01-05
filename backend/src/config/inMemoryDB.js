/**
 * In-Memory Database Implementation
 * Fallback for development when MongoDB is not available
 */

const logger = require('../utils/logger');

class InMemoryDB {
  constructor() {
    this.collections = {
      users: [],
      reports: [],
      classifications: [],
      auditLogs: []
    };
    this.connected = false;
    this.logger = logger;
  }

  /**
   * Connect to in-memory database
   */
  async connect() {
    this.connected = true;
    this.logger.info('✅ In-Memory Database connected (Development Mode)');
    this.seedDefaultData();
    return true;
  }

  /**
   * Seed default data for testing
   */
  seedDefaultData() {
    const bcrypt = require('bcryptjs');
    const saltRounds = 12;

    // Default users
    this.collections.users = [
      {
        _id: 'user_admin_001',
        name: 'Admin User',
        email: 'admin@example.com',
        password: bcrypt.hashSync('password123', saltRounds),
        role: 'admin',
        organization: 'System Administration',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: 'user_reviewer_001',
        name: 'Independent Reviewer',
        email: 'reviewer@example.com',
        password: bcrypt.hashSync('password123', saltRounds),
        role: 'reviewer',
        organization: 'Fact-Checking Organization',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: 'user_journalist_001',
        name: 'Journalist User',
        email: 'journalist@example.com',
        password: bcrypt.hashSync('password123', saltRounds),
        role: 'journalist',
        organization: 'Independent Media',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: 'user_citizen_001',
        name: 'Citizen User',
        email: 'citizen@example.com',
        password: bcrypt.hashSync('password123', saltRounds),
        role: 'citizen',
        organization: 'Public',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    this.logger.info(`✅ Seeded ${this.collections.users.length} default users`);
    this.logger.info('📝 Default credentials: admin@example.com / password123');
  }

  /**
   * Get collection
   */
  collection(name) {
    if (!this.collections[name]) {
      this.collections[name] = [];
    }

    return {
      // Find operations
      find: (query = {}) => ({
        toArray: async () => this._find(name, query),
        sort: (sortObj) => ({
          toArray: async () => this._find(name, query).sort((a, b) => {
            const field = Object.keys(sortObj)[0];
            const order = sortObj[field];
            if (a[field] < b[field]) return order === 1 ? -1 : 1;
            if (a[field] > b[field]) return order === 1 ? 1 : -1;
            return 0;
          })
        }),
        limit: (num) => ({
          toArray: async () => this._find(name, query).slice(0, num)
        }),
        skip: (num) => ({
          toArray: async () => this._find(name, query).slice(num)
        })
      }),
      
      findOne: async (query) => {
        const results = this._find(name, query);
        return results[0] || null;
      },

      findById: async (id) => {
        return this.collections[name].find(doc => doc._id === id) || null;
      },

      // Insert operations
      insertOne: async (doc) => {
        const newDoc = {
          ...doc,
          _id: doc._id || this._generateId(),
          createdAt: doc.createdAt || new Date(),
          updatedAt: doc.updatedAt || new Date()
        };
        this.collections[name].push(newDoc);
        return { insertedId: newDoc._id, acknowledged: true };
      },

      insertMany: async (docs) => {
        const insertedIds = [];
        docs.forEach(doc => {
          const newDoc = {
            ...doc,
            _id: doc._id || this._generateId(),
            createdAt: doc.createdAt || new Date(),
            updatedAt: doc.updatedAt || new Date()
          };
          this.collections[name].push(newDoc);
          insertedIds.push(newDoc._id);
        });
        return { insertedIds, acknowledged: true };
      },

      // Update operations
      updateOne: async (query, update) => {
        const doc = this._find(name, query)[0];
        if (doc) {
          const updateData = update.$set || update;
          Object.assign(doc, updateData, { updatedAt: new Date() });
          return { modifiedCount: 1, acknowledged: true };
        }
        return { modifiedCount: 0, acknowledged: true };
      },

      updateMany: async (query, update) => {
        const docs = this._find(name, query);
        const updateData = update.$set || update;
        docs.forEach(doc => {
          Object.assign(doc, updateData, { updatedAt: new Date() });
        });
        return { modifiedCount: docs.length, acknowledged: true };
      },

      // Delete operations
      deleteOne: async (query) => {
        const index = this.collections[name].findIndex(doc => this._matchQuery(doc, query));
        if (index !== -1) {
          this.collections[name].splice(index, 1);
          return { deletedCount: 1, acknowledged: true };
        }
        return { deletedCount: 0, acknowledged: true };
      },

      deleteMany: async (query) => {
        const initialLength = this.collections[name].length;
        this.collections[name] = this.collections[name].filter(doc => !this._matchQuery(doc, query));
        return { deletedCount: initialLength - this.collections[name].length, acknowledged: true };
      },

      // Count operations
      countDocuments: async (query = {}) => {
        return this._find(name, query).length;
      },

      // Aggregate operations
      aggregate: (pipeline) => ({
        toArray: async () => {
          let results = [...this.collections[name]];
          // Basic aggregation support
          for (const stage of pipeline) {
            if (stage.$match) {
              results = results.filter(doc => this._matchQuery(doc, stage.$match));
            }
            if (stage.$group) {
              // Basic grouping
              const grouped = {};
              results.forEach(doc => {
                const key = JSON.stringify(stage.$group._id);
                if (!grouped[key]) {
                  grouped[key] = { _id: stage.$group._id, count: 0 };
                }
                grouped[key].count++;
              });
              results = Object.values(grouped);
            }
            if (stage.$sort) {
              const field = Object.keys(stage.$sort)[0];
              const order = stage.$sort[field];
              results.sort((a, b) => {
                if (a[field] < b[field]) return order === 1 ? -1 : 1;
                if (a[field] > b[field]) return order === 1 ? 1 : -1;
                return 0;
              });
            }
            if (stage.$limit) {
              results = results.slice(0, stage.$limit);
            }
          }
          return results;
        }
      })
    };
  }

  /**
   * Find documents matching query
   */
  _find(collectionName, query = {}) {
    if (!this.collections[collectionName]) {
      return [];
    }
    if (Object.keys(query).length === 0) {
      return [...this.collections[collectionName]];
    }
    return this.collections[collectionName].filter(doc => this._matchQuery(doc, query));
  }

  /**
   * Check if document matches query
   */
  _matchQuery(doc, query) {
    return Object.keys(query).every(key => {
      if (query[key] && typeof query[key] === 'object') {
        // Handle operators
        if (query[key].$in) {
          return query[key].$in.includes(doc[key]);
        }
        if (query[key].$ne) {
          return doc[key] !== query[key].$ne;
        }
        if (query[key].$gt) {
          return doc[key] > query[key].$gt;
        }
        if (query[key].$gte) {
          return doc[key] >= query[key].$gte;
        }
        if (query[key].$lt) {
          return doc[key] < query[key].$lt;
        }
        if (query[key].$lte) {
          return doc[key] <= query[key].$lte;
        }
      }
      return doc[key] === query[key];
    });
  }

  /**
   * Generate unique ID
   */
  _generateId() {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Disconnect
   */
  async disconnect() {
    this.connected = false;
    this.logger.info('In-Memory Database disconnected');
  }

  /**
   * Clear all data
   */
  async clearAll() {
    Object.keys(this.collections).forEach(key => {
      this.collections[key] = [];
    });
    this.logger.info('All in-memory data cleared');
  }
}

// Export singleton instance
const inMemoryDB = new InMemoryDB();
module.exports = inMemoryDB;
