import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/dal";
import { logoutAction } from "@/lib/auth/actions";
import { ButtonLink } from "@/components/ui/button";
import { NavDropdown, dropdownLink } from "./nav-dropdown";

export async function UserNav() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <nav aria-label="Account" className="flex items-center gap-1">
        <Link href="/login" className="text-ink hover:text-crayon rounded-md px-1.5 py-2 text-[0.9rem] font-semibold whitespace-nowrap sm:px-2.5">
          Sign in
        </Link>
        <span className="hidden sm:block">
          <ButtonLink href="/register" className="min-h-10 px-3.5 py-2 text-[0.9rem]! whitespace-nowrap">
            Create free account
          </ButtonLink>
        </span>
      </nav>
    );
  }

  return (
    <nav aria-label="Account" className="flex items-center">
      <NavDropdown label="Account" align="right" panelClass="w-56">
        <Link href="/account" className={dropdownLink}>
          My account
        </Link>
        <Link href="/account/saved" className={dropdownLink}>
          Saved sheets
        </Link>
        {user.role === "ADMIN" ? (
          <Link href="/admin" className={dropdownLink}>
            Admin
          </Link>
        ) : null}
        <form action={logoutAction} className="border-edge mt-1 border-t pt-1">
          <button type="submit" className={`${dropdownLink} text-pencil w-full text-left font-normal`}>
            Sign out
          </button>
        </form>
      </NavDropdown>
    </nav>
  );
}

const menuLink = "flex min-h-11 items-center rounded-md px-2 font-semibold hover:text-crayon";

/** Account links inside the mobile menu. */
export async function MobileAccountLinks() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <Link href="/login" className={menuLink}>
          Sign in
        </Link>
        <Link href="/register" className={menuLink}>
          Create free account
        </Link>
      </>
    );
  }
  return (
    <>
      <Link href="/account" className={menuLink}>
        My account
      </Link>
      <Link href="/account/saved" className={menuLink}>
        Saved sheets
      </Link>
      {user.role === "ADMIN" ? (
        <Link href="/admin" className={menuLink}>
          Admin
        </Link>
      ) : null}
      <form action={logoutAction}>
        <button type="submit" className={`${menuLink} text-pencil w-full`}>
          Sign out
        </button>
      </form>
    </>
  );
}
