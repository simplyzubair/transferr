import "dotenv/config";
import bcrypt from "bcryptjs";
import { permissionCatalog } from "@nas/shared";
import { prisma } from "../src/client";

const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@example.com";
const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!";

async function main() {
  const permissions = await Promise.all(
    permissionCatalog.map((permission) =>
      prisma.permission.upsert({
        where: { key: permission.key },
        update: {
          label: permission.label,
          description: permission.description
        },
        create: {
          key: permission.key,
          label: permission.label,
          description: permission.description
        }
      })
    )
  );

  const adminRole = await prisma.role.upsert({
    where: { slug: "admin" },
    update: { name: "Admin", description: "Full platform access" },
    create: { slug: "admin", name: "Admin", description: "Full platform access" }
  });

  await Promise.all(
    permissions.map((permission) =>
      prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: adminRole.id, permissionId: permission.id } },
        update: {},
        create: { roleId: adminRole.id, permissionId: permission.id }
      })
    )
  );

  const memberRole = await prisma.role.upsert({
    where: { slug: "team-member" },
    update: { name: "Team member", description: "Can upload, download, and create transfers" },
    create: {
      slug: "team-member",
      name: "Team member",
      description: "Can upload, download, and create transfers"
    }
  });

  const memberPermissionKeys = [
    "files:view",
    "files:upload",
    "files:download",
    "files:share",
    "transfers:create"
  ];

  await Promise.all(
    permissions
      .filter((permission) => memberPermissionKeys.includes(permission.key))
      .map((permission) =>
        prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: memberRole.id, permissionId: permission.id } },
          update: {},
          create: { roleId: memberRole.id, permissionId: permission.id }
        })
      )
  );

  const clientRole = await prisma.role.upsert({
    where: { slug: "client" },
    update: { name: "Client", description: "Can access assigned workspaces and download shared files" },
    create: {
      slug: "client",
      name: "Client",
      description: "Can access assigned workspaces and download shared files"
    }
  });

  const clientPermissionKeys = ["files:view", "files:upload", "files:download"];

  await Promise.all(
    permissions
      .filter((permission) => clientPermissionKeys.includes(permission.key))
      .map((permission) =>
        prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: clientRole.id, permissionId: permission.id } },
          update: {},
          create: { roleId: clientRole.id, permissionId: permission.id }
        })
      )
  );

  const storageProvider = await prisma.storageProvider.upsert({
    where: { id: "default-local-storage" },
    update: {
      name: "Local storage",
      type: "LOCAL",
      isDefault: true,
      config: { root: process.env.STORAGE_LOCAL_ROOT ?? "./storage/files" }
    },
    create: {
      id: "default-local-storage",
      name: "Local storage",
      type: "LOCAL",
      isDefault: true,
      config: { root: process.env.STORAGE_LOCAL_ROOT ?? "./storage/files" }
    }
  });

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      roleId: adminRole.id,
      status: "ACTIVE"
    },
    create: {
      email: adminEmail,
      name: "NAS Admin",
      passwordHash,
      roleId: adminRole.id,
      quotaBytes: BigInt(10 * 1024 * 1024 * 1024)
    }
  });

  console.log(`Seeded admin ${adminEmail} and storage provider ${storageProvider.name}.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
